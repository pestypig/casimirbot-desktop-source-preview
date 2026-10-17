import { execFile, execFileSync, spawn } from "node:child_process";
import { existsSync, lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const buildName = /^release-[A-Za-z0-9][A-Za-z0-9.-]*$/u;

export type PrivateDevUpdateContext = Readonly<{
  desktopRoot: string;
  scriptPath: string;
  runningBuild: string;
}>;

export type PrivateDevUpdateState = Readonly<{
  phase: "unavailable" | "idle" | "ready" | "error";
  runningBuild: string | null;
  selectedBuild: string | null;
  pendingBuild: string | null;
  rollbackBuild: string | null;
  profileSelected: boolean;
  lastHandoff: { from: string; to: string; at: string } | null;
  errorCode: string | null;
}>;

const unavailable: PrivateDevUpdateState = Object.freeze({
  phase: "unavailable", runningBuild: null, selectedBuild: null,
  pendingBuild: null, rollbackBuild: null, profileSelected: false,
  lastHandoff: null, errorCode: null,
});

export function resolvePrivateDevUpdateContext(executable: string, enabled: boolean): PrivateDevUpdateContext | null {
  if (!enabled || process.platform !== "win32" || path.basename(executable).toLowerCase() !== "casimirbot.exe") return null;
  const unpacked = path.dirname(executable);
  const build = path.dirname(unpacked);
  const desktopRoot = path.dirname(build);
  if (path.basename(unpacked) !== "win-unpacked" || !buildName.test(path.basename(build))) return null;
  try {
    if (lstatSync(build).isSymbolicLink() || lstatSync(desktopRoot).isSymbolicLink()) return null;
    const rootReal = realpathSync.native(desktopRoot);
    if (path.dirname(realpathSync.native(build)) !== rootReal) return null;
    const scriptPath = path.join(rootReal, "scripts", "private-dev-channel.mjs");
    if (!existsSync(scriptPath) || !existsSync(path.join(rootReal, ".private-dev-channel.json"))) return null;
    return Object.freeze({ desktopRoot: rootReal, scriptPath, runningBuild: path.basename(build) });
  } catch { return null; }
}

const validName = (value: unknown): value is string => typeof value === "string" && buildName.test(value);
const optionalName = (value: unknown): string | null => validName(value) ? value : null;

export function parsePrivateDevChannelState(raw: unknown, runningBuild: string): PrivateDevUpdateState {
  if (!raw || typeof raw !== "object") throw Error("private_channel_status_invalid");
  const value = raw as Record<string, unknown>;
  const current = optionalName(value.current);
  if (!current) throw Error("private_channel_status_invalid");
  const pending = optionalName(value.pending);
  const last = value.lastHandoff && typeof value.lastHandoff === "object"
    ? value.lastHandoff as Record<string, unknown> : null;
  const lastHandoff = last && validName(last.from) && validName(last.to) &&
    typeof last.at === "string" && Number.isFinite(Date.parse(last.at))
    ? { from: last.from, to: last.to, at: last.at } : null;
  const lastError = value.lastHandoffError && typeof value.lastHandoffError === "object"
    ? value.lastHandoffError as Record<string, unknown> : null;
  const lastErrorCode = lastError && typeof lastError.code === "string" &&
    /^[a-z][a-z0-9_]{2,79}$/u.test(lastError.code) ? lastError.code : null;
  return Object.freeze({
    phase: current !== runningBuild ? "error" : pending ? "ready" : "idle",
    runningBuild, selectedBuild: current, pendingBuild: pending,
    rollbackBuild: optionalName(value.rollback), profileSelected: value.profileSelected === true,
    lastHandoff, errorCode: current !== runningBuild
      ? "private_channel_running_build_mismatch" : lastErrorCode,
  });
}

export async function readPrivateDevUpdateState(context: PrivateDevUpdateContext | null): Promise<PrivateDevUpdateState> {
  if (!context) return unavailable;
  try {
    const { stdout } = await execFileAsync("node", [context.scriptPath, "status-json"], {
      cwd: context.desktopRoot, encoding: "utf8", windowsHide: true, timeout: 15_000,
      maxBuffer: 64 * 1024,
    });
    return parsePrivateDevChannelState(JSON.parse(stdout), context.runningBuild);
  } catch {
    return Object.freeze({ ...unavailable, phase: "error", runningBuild: context.runningBuild,
      errorCode: "private_channel_verification_failed" });
  }
}

export function minecraftProcessBlocksPrivateRestart(commandLines: readonly (string | null)[]): boolean {
  return commandLines.some(line => line === null || /(?:minecraft|fabric|helix-fabric)/iu.test(line));
}

export function inspectMinecraftProcessForPrivateRestart(): "clear" | "minecraft_running" | "unknown" {
  if (process.platform !== "win32") return "unknown";
  try {
    const output = execFileSync("powershell.exe", ["-NoProfile", "-Command",
      "$items = Get-CimInstance Win32_Process -Filter \"Name = 'java.exe' OR Name = 'javaw.exe'\"; $items | ForEach-Object { if ($null -eq $_.CommandLine) { '<unknown>' } else { $_.CommandLine } }"],
    { encoding: "utf8", windowsHide: true, timeout: 10_000, maxBuffer: 128 * 1024 });
    const lines = output.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
    if (lines.includes("<unknown>")) return "unknown";
    return minecraftProcessBlocksPrivateRestart(lines) ? "minecraft_running" : "clear";
  } catch { return "unknown"; }
}

export async function startPrivateDevHandoff(context: PrivateDevUpdateContext, state: PrivateDevUpdateState,
  oldPid: number): Promise<void> {
  if (state.phase !== "ready" || state.runningBuild !== context.runningBuild ||
      state.selectedBuild !== context.runningBuild || !state.pendingBuild || !state.profileSelected)
    throw Error("private_channel_handoff_not_ready");
  if (!Number.isSafeInteger(oldPid) || oldPid <= 0) throw Error("private_channel_invalid_old_pid");
  await new Promise<void>((resolve, reject) => {
    const child = spawn("node", [context.scriptPath, "handoff", context.runningBuild,
      state.pendingBuild!, String(oldPid)], {
      cwd: context.desktopRoot, detached: true, stdio: "ignore", windowsHide: true,
    });
    child.once("error", reject);
    child.once("spawn", () => { child.unref(); resolve(); });
  });
}
