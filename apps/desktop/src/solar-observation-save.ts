import { open } from "node:fs/promises";
import path from "node:path";
import { serializeObservationSnapshot, SOLAR_OBSERVATION_SNAPSHOT_MAX_BYTES } from "../../../shared/solar-observation-replay";
import type { SolarObservationSaveResult } from "../../../shared/solar-observation-save";
import { parseActiveDesktopAccount, type ActiveDesktopAccount } from "./active-account-session";

export function parseSolarObservationSaveAccount(payload: unknown): ActiveDesktopAccount | null {
  const account = parseActiveDesktopAccount(payload);
  const session = payload && typeof payload === "object" && !Array.isArray(payload)
    ? (payload as { session?: { profile?: { auth_mode?: unknown } } }).session : null;
  const authMode = session?.profile?.auth_mode;
  return account && ["web_auth", "local_dev_profile", "local_password_profile", "password_account"]
    .includes(String(authMode)) ? account : null;
}

export function createSolarObservationOwnerGuard(
  readAccount: () => Promise<ActiveDesktopAccount | null>,
): () => Promise<void> {
  let owner: ActiveDesktopAccount | null = null;
  return async () => {
    const current = await readAccount();
    if (!current || (owner && (current.sessionId !== owner.sessionId ||
        current.profileId !== owner.profileId || current.accountType !== owner.accountType)))
      throw new Error("solar_observation_owner_session_required");
    owner = current;
  };
}

/** Only an explicit native cancellation is a cancellation; incomplete results fail. */
export function solarObservationDialogDestination(selected: { canceled: boolean; filePath?: string }): string | null {
  if (selected.canceled) return null;
  if (typeof selected.filePath !== "string" || selected.filePath.trim().length === 0)
    throw new Error("Observation dialog returned no destination");
  return selected.filePath;
}

export function isSolarObservationSaveSenderTrusted(input: {
  sender: { isDestroyed(): boolean; mainFrame: unknown };
  frame: { url: string } | null;
  owner: { isDestroyed(): boolean; webContents: unknown } | null;
  trustedUrl: (url: string) => boolean;
}): boolean {
  return !!input.owner && !input.owner.isDestroyed() && !input.sender.isDestroyed() &&
    input.sender === input.owner.webContents && !!input.frame &&
    input.frame === input.sender.mainFrame && input.trustedUrl(input.frame.url);
}

/** No renderer-supplied destination; only a native, user-selected new JSON file. */
export function createSolarObservationSaver(dependencies: {
  authorize: () => Promise<void>;
  selectDestination: () => Promise<string | null>;
}) {
  let busy = false;
  return async (input: unknown): Promise<SolarObservationSaveResult> => {
    if (busy) return { status: "failed", reason: "Another observation save is pending" };
    busy = true;
    try {
      await dependencies.authorize();
      if (typeof input !== "string" || Buffer.byteLength(input, "utf8") > SOLAR_OBSERVATION_SNAPSHOT_MAX_BYTES)
        return { status: "failed", reason: "Expected observation JSON within the 8 MB limit" };
      const text = await serializeObservationSnapshot(JSON.parse(input));
      const destination = await dependencies.selectDestination();
      if (destination === null) return { status: "cancelled" };
      // Re-check the authenticated session and renderer after the modal dialog.
      await dependencies.authorize();
      if (!path.isAbsolute(destination) || path.extname(destination).toLowerCase() !== ".json" ||
          (process.platform === "win32" && (destination.slice(2).includes(":") ||
            /^(?:\\\\[?.]\\)/.test(destination))))
        return { status: "failed", reason: "Select a new .json file" };
      const handle = await open(destination, "wx", 0o600);
      try {
        await handle.writeFile(text, "utf8");
        await handle.sync();
      } finally {
        await handle.close();
      }
      return { status: "saved", fileName: path.basename(destination), bytes: Buffer.byteLength(text, "utf8") };
    } catch (error) {
      return { status: "failed", reason: (error as NodeJS.ErrnoException)?.code === "EEXIST"
        ? "File already exists; choose a new name (existing files are never overwritten)"
        : "Observation save failed validation, authorization or file writing" };
    } finally {
      busy = false;
    }
  };
}
