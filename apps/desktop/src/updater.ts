import { app } from "electron";
import { autoUpdater } from "electron-updater";
import { readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { verifyDesktopUpdateCandidate, verifyDownloadedDesktopUpdatePackage } from "./desktop-update-manifest";
import { clearDesktopUpdateProfileHandoff, writeDesktopUpdateProfileHandoff } from "./desktop-update-profile-handoff";
import {
  DESKTOP_UPDATE_STATE_SCHEMA_VERSION,
  type DesktopUpdatePhase,
  type DesktopUpdateState,
} from "../../../shared/desktop-update";

declare const __CASIMIR_DESKTOP_BINARY_REPOSITORY__: string;
declare const __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__: string;

type UpdateStatePublisher = (state: DesktopUpdateState) => void;
type DesktopUpdaterBridge = Pick<
  typeof autoUpdater,
  | "autoDownload"
  | "autoInstallOnAppQuit"
  | "allowPrerelease"
  | "allowDowngrade"
  | "disableWebInstaller"
  | "on"
  | "checkForUpdates"
  | "downloadUpdate"
  | "quitAndInstall"
>;

const FIRST_UPDATE_CHECK_DELAY_MS = 15_000;
const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60_000;
const UPDATE_HANDOFF_JOURNAL = "desktop-update-handoff.json";

export const isEligibleDesktopUpdateInstall = (input: {
  packaged: boolean;
  platform: string;
  resourcesPath: string | undefined;
  expectedBinaryRepository: string;
  appUpdateConfig?: string;
}): boolean => {
  if (!input.packaged || input.platform !== "win32" || !input.expectedBinaryRepository) return false;
  const config = input.appUpdateConfig ?? (() => {
    if (!input.resourcesPath) return "";
    const configPath = path.join(input.resourcesPath, "app-update.yml");
    try { return readFileSync(configPath, "utf8"); } catch { return ""; }
  })();
  const provider = /^provider:\s*["']?github["']?\s*$/imu.test(config);
  const ownerMatch = config.match(/^owner:\s*["']?([^\r\n"']+)["']?\s*$/imu);
  const repoMatch = config.match(/^repo:\s*["']?([^\r\n"']+)["']?\s*$/imu);
  if (!provider || !getDesktopUpdatePublisher(config) || !ownerMatch || !repoMatch) return false;
  return `${ownerMatch[1].trim()}/${repoMatch[1].trim()}`.toLowerCase() === input.expectedBinaryRepository.toLowerCase();
};

export const getDesktopUpdatePublisher = (appUpdateConfig: string): string | null => {
  const scalar = appUpdateConfig.match(/^publisherName:[ \t]*(?:["']([^"'\r\n]+)["']|([^\s#-][^\r\n]*))[ \t]*$/imu);
  if (scalar) return (scalar[1] ?? scalar[2]).trim();
  const list = appUpdateConfig.match(/^publisherName:[ \t]*\r?\n[ \t]*-[ \t]*(?:["']([^"'\r\n]+)["']|([^\s#][^\r\n]*))[ \t]*$/imu);
  return list ? (list[1] ?? list[2]).trim() : null;
};

const readHandoffJournal = (filePath: string): { fromVersion: string; toVersion: string } | null => {
  try {
    const value = JSON.parse(readFileSync(filePath, "utf8")) as Record<string, unknown>;
    if (value.schema !== "casimir_desktop_update_handoff/1" ||
        typeof value.fromVersion !== "string" || typeof value.toVersion !== "string") return null;
    return { fromVersion: value.fromVersion, toVersion: value.toVersion };
  } catch {
    return null;
  }
};

const writeHandoffJournal = (filePath: string, fromVersion: string, toVersion: string): void => {
  if (!toVersion) throw new Error("update target version is missing");
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  try {
    writeFileSync(temporaryPath, JSON.stringify({
      schema: "casimir_desktop_update_handoff/1",
      fromVersion,
      toVersion,
      startedAt: new Date().toISOString(),
    }), { encoding: "utf8", flag: "wx" });
    renameSync(temporaryPath, filePath);
  } catch (error) {
    try { unlinkSync(temporaryPath); } catch { /* keep original failure */ }
    throw error;
  }
};

const removeHandoffJournal = (filePath: string): void => {
  try { unlinkSync(filePath); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
};

const compiledBinaryRepository = typeof __CASIMIR_DESKTOP_BINARY_REPOSITORY__ === "string"
  ? __CASIMIR_DESKTOP_BINARY_REPOSITORY__
  : "";
const compiledManifestPublicKey = typeof __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__ === "string"
  ? __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__
  : "";

const hasInstalledUpdateFeed = (expectedBinaryRepository: string): boolean =>
  isEligibleDesktopUpdateInstall({
    packaged: app.isPackaged,
    platform: process.platform,
    resourcesPath: typeof process.resourcesPath === "string" ? process.resourcesPath : undefined,
    expectedBinaryRepository,
  });

const errorCode = (error: unknown): string => {
  const message = error instanceof Error ? error.message : String(error);
  if (/signature/i.test(message)) return "signature_verification_failed";
  if (/checksum|sha512/i.test(message)) return "checksum_verification_failed";
  if (/network|ENOTFOUND|ECONN|ETIMEDOUT/i.test(message)) {
    return "update_network_error";
  }
  return "update_failed";
};

export class DesktopUpdateController {
  private state: DesktopUpdateState;
  private initialized = false;
  private downloading = false;
  private readonly available: boolean;
  private handoffIncomplete = false;
  private availableUpdateInfo: { version: string; files: Array<{ url: string; sha512: string }> } | null = null;
  private expectedDownloadedPackage: { fileName: string; sha256: string; version: string } | null = null;

  constructor(
    packaged: boolean,
    private readonly publish: UpdateStatePublisher,
    feedConfigured = hasInstalledUpdateFeed(compiledBinaryRepository),
    private readonly currentVersion = app.getVersion(),
    private readonly updater: DesktopUpdaterBridge = autoUpdater,
    private readonly expectedBinaryRepository = compiledBinaryRepository,
    private readonly handoffJournalPath = path.join(app.getPath("userData"), UPDATE_HANDOFF_JOURNAL),
    private readonly candidateVerifier: typeof verifyDesktopUpdateCandidate = verifyDesktopUpdateCandidate,
    private readonly publisherProvider = (): string | null => {
      try { return getDesktopUpdatePublisher(readFileSync(path.join(process.resourcesPath, "app-update.yml"), "utf8")); }
      catch { return null; }
    },
    private profileHandoff: { appDataPath: string; customProfile: boolean } = { appDataPath: "", customProfile: false },
  ) {
    this.available = packaged && feedConfigured && Boolean(this.expectedBinaryRepository);
    this.state = this.buildState(this.available ? "idle" : "unavailable");
  }

  setProfileHandoff(config: { appDataPath: string; customProfile: boolean }): void {
    this.profileHandoff = config;
  }

  private buildState(
    phase: DesktopUpdatePhase,
    patch: Partial<DesktopUpdateState> = {},
  ): DesktopUpdateState {
    return Object.freeze({
      schemaVersion: DESKTOP_UPDATE_STATE_SCHEMA_VERSION,
      phase,
      currentVersion: this.currentVersion,
      availableVersion: null,
      progressPercent: null,
      errorCode: null,
      canCheck: this.available && ["idle", "available", "error"].includes(phase),
      canDownload: this.available && phase === "available",
      canInstall: this.available && phase === "downloaded",
      ...patch,
    });
  }

  private setState(
    phase: DesktopUpdatePhase,
    patch: Partial<DesktopUpdateState> = {},
  ): void {
    this.state = this.buildState(phase, patch);
    this.publish(this.state);
  }

  initialize(): void {
    if (this.initialized) return;
    this.initialized = true;
    if (!this.available) return;

    const previousHandoff = readHandoffJournal(this.handoffJournalPath);
    if (previousHandoff?.toVersion === this.currentVersion) {
      // The new version reached application startup. The installer handoff is
      // considered recovered, but the old installer is never silently run.
      try { removeHandoffJournal(this.handoffJournalPath); } catch { /* startup remains usable */ }
    } else if (previousHandoff?.fromVersion === this.currentVersion) {
      this.handoffIncomplete = true;
      this.setState("error", {
        availableVersion: previousHandoff.toVersion,
        errorCode: "update_install_incomplete",
      });
    } else if (previousHandoff) {
      // A different version was manually repaired or forward-installed.
      try { removeHandoffJournal(this.handoffJournalPath); } catch { /* startup remains usable */ }
    }

    // Checking can be automatic, but downloading and installing are explicit
    // user choices. In particular, an ordinary application quit must never
    // silently turn into an installer run.
    this.updater.autoDownload = false;
    this.updater.autoInstallOnAppQuit = false;
    // GitHubProvider's prerelease Atom path only recognizes SemVer-shaped
    // tags. Our immutable desktop-v<version> tags use the published release
    // path and latest.yml even while the app version has an alpha suffix.
    this.updater.allowPrerelease = false;
    this.updater.allowDowngrade = false;
    this.updater.disableWebInstaller = true;

    this.updater.on("checking-for-update", () => this.setState("checking"));
    this.updater.on("update-not-available", () => this.setState("idle"));
    this.updater.on("update-available", (info) => {
      if (this.downloading) return;
      this.availableUpdateInfo = info;
      this.setState("available", {
        availableVersion: info.version,
      });
    });
    this.updater.on("download-progress", (progress) => {
      this.setState("downloading", {
        availableVersion: this.state.availableVersion,
        progressPercent: Math.max(0, Math.min(100, progress.percent)),
      });
    });
    this.updater.on("update-downloaded", (info) => {
      // Wait for the staged byte check before enabling installation.
      this.setState("downloading", { availableVersion: info.version, progressPercent: 100 });
    });
    this.updater.on("error", (error) => {
      this.setState("error", {
        availableVersion: this.state.availableVersion,
        errorCode: errorCode(error),
      });
    });

    // A packaged directory without app-update.yml never reaches this path.
    // Checks may be automatic, but the user must explicitly download and then
    // select Restart and install. Profile data remains in Electron userData,
    // outside the versioned application install directory; updates do not
    // create or renew task pairings, tunnel trust, or other security grants.
    if (!this.handoffIncomplete) {
      const firstCheck = setTimeout(() => void this.check(), FIRST_UPDATE_CHECK_DELAY_MS);
      firstCheck.unref?.();
      const periodicCheck = setInterval(() => {
        if (this.state.canCheck) void this.check();
      }, UPDATE_CHECK_INTERVAL_MS);
      periodicCheck.unref?.();
    }
  }

  getState(): DesktopUpdateState {
    return this.state;
  }

  async check(): Promise<DesktopUpdateState> {
    if (!this.state.canCheck) return this.state;
    this.setState("checking");
    try {
      await this.updater.checkForUpdates();
    } catch (error) {
      this.setState("error", { errorCode: errorCode(error) });
    }
    return this.state;
  }

  async download(): Promise<DesktopUpdateState> {
    if (!this.state.canDownload || this.downloading) return this.state;
    this.downloading = true;
    this.setState("downloading", {
      availableVersion: this.state.availableVersion,
      progressPercent: 0,
    });
    try {
      return await this.verifyAndDownload();
    } finally {
      this.downloading = false;
    }
  }

  private async verifyAndDownload(): Promise<DesktopUpdateState> {
    try {
      const updateInfo = this.availableUpdateInfo;
      const expectedPublisher = this.publisherProvider();
      if (!updateInfo || !expectedPublisher) throw new Error("release_manifest_verification_failed");
      this.expectedDownloadedPackage = await this.candidateVerifier({
        repository: this.expectedBinaryRepository,
        version: updateInfo.version,
        expectedPublisher,
        publicKeyPem: compiledManifestPublicKey,
        files: updateInfo.files,
      });
    } catch {
      this.setState("error", {
        availableVersion: this.state.availableVersion,
        errorCode: "release_manifest_verification_failed",
      });
      return this.state;
    }
    this.setState("downloading", {
      availableVersion: this.state.availableVersion,
      progressPercent: 0,
    });
    try {
      const downloadedPaths = await this.updater.downloadUpdate();
      const expectedPackage = this.expectedDownloadedPackage;
      if (!expectedPackage || expectedPackage.version !== this.state.availableVersion ||
          !await verifyDownloadedDesktopUpdatePackage(downloadedPaths, expectedPackage)) {
        this.setState("error", {
          availableVersion: this.state.availableVersion,
          errorCode: "checksum_verification_failed",
        });
      } else {
        this.setState("downloaded", { availableVersion: expectedPackage.version });
      }
    } catch (error) {
      this.setState("error", {
        availableVersion: this.state.availableVersion,
        errorCode: errorCode(error),
      });
    }
    return this.state;
  }

  install(): DesktopUpdateState {
    if (!this.state.canInstall) return this.state;
    const toVersion = this.state.availableVersion ?? "";
    const profilePath = path.dirname(this.handoffJournalPath);
    let journalWritten = false;
    let profileHandoffWritten = false;
    try {
      writeHandoffJournal(this.handoffJournalPath, this.currentVersion, toVersion);
      journalWritten = true;
      if (this.profileHandoff.customProfile) {
        writeDesktopUpdateProfileHandoff({
          appDataPath: this.profileHandoff.appDataPath,
          profilePath,
          fromVersion: this.currentVersion,
          toVersion,
        });
        profileHandoffWritten = true;
      }
    } catch {
      if (journalWritten) {
        try { removeHandoffJournal(this.handoffJournalPath); } catch { /* preserve original failure */ }
      }
      this.setState("error", {
        availableVersion: this.state.availableVersion,
        errorCode: "update_handoff_storage_failed",
      });
      return this.state;
    }
    try {
      // Assisted NSIS installers honor --force-run only with /S. The user has
      // already chosen Restart and install, so run the update without another
      // wizard and let NSIS relaunch the installed app after the files settle.
      this.updater.quitAndInstall(true, true);
    } catch {
      try { removeHandoffJournal(this.handoffJournalPath); } catch { /* the incomplete journal remains visible on relaunch */ }
      if (profileHandoffWritten) {
        clearDesktopUpdateProfileHandoff({
          appDataPath: this.profileHandoff.appDataPath, profilePath, toVersion,
        });
      }
      this.setState("error", {
        availableVersion: this.state.availableVersion,
        errorCode: "update_handoff_failed",
      });
    }
    return this.state;
  }
}
