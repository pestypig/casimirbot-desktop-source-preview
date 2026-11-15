import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

const SCHEMA = "casimir_desktop_update_profile_handoff/1";
const JOURNAL = "desktop-update-handoff.json";
const MARKER = "desktop-update-profile-handoff.json";
const MAX_AGE_MS = 2 * 60 * 60_000;
const MAX_CLOCK_SKEW_MS = 5 * 60_000;

type Handoff = Readonly<{
  schema: typeof SCHEMA;
  profilePath: string;
  fromVersion: string;
  toVersion: string;
  startedAt: string;
}>;

const localWindowsDirectory = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-zA-Z]:[\\/]/.test(value) &&
  !value.startsWith("\\\\") &&
  !/[\r\n\u0000-\u001f]/.test(value);

const markerPath = (appDataPath: string): string =>
  path.join(appDataPath, "@casimirbot", MARKER);

const readJson = (filePath: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(readFileSync(filePath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

const matchingJournal = (profilePath: string, record: Handoff): boolean => {
  const journal = readJson(path.join(profilePath, JOURNAL));
  return journal?.schema === "casimir_desktop_update_handoff/1" &&
    journal.fromVersion === record.fromVersion &&
    journal.toVersion === record.toVersion &&
    journal.startedAt === record.startedAt;
};

/** The installer cannot forward --user-data-dir to its automatic --updated launch. */
export function writeDesktopUpdateProfileHandoff(input: Readonly<{
  appDataPath: string;
  profilePath: string;
  fromVersion: string;
  toVersion: string;
}>): void {
  if (!localWindowsDirectory(input.profilePath) || !existsSync(input.profilePath) ||
      !statSync(input.profilePath).isDirectory()) {
    throw new Error("update profile is not an existing local directory");
  }
  const journal = readJson(path.join(input.profilePath, JOURNAL));
  if (journal?.schema !== "casimir_desktop_update_handoff/1" ||
      journal.fromVersion !== input.fromVersion ||
      journal.toVersion !== input.toVersion ||
      typeof journal.startedAt !== "string" ||
      !Number.isFinite(Date.parse(journal.startedAt))) {
    throw new Error("update profile journal does not match the staged update");
  }
  const record: Handoff = {
    schema: SCHEMA,
    profilePath: path.win32.resolve(input.profilePath),
    fromVersion: input.fromVersion,
    toVersion: input.toVersion,
    startedAt: journal.startedAt,
  };
  const destination = markerPath(input.appDataPath);
  mkdirSync(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.tmp-${process.pid}`;
  try {
    writeFileSync(temporary, JSON.stringify(record), { encoding: "utf8", flag: "wx" });
    renameSync(temporary, destination);
  } catch (error) {
    try { unlinkSync(temporary); } catch { /* retain original error */ }
    throw error;
  }
}

export function clearDesktopUpdateProfileHandoff(input: Readonly<{
  appDataPath: string;
  profilePath: string;
  toVersion: string;
}>): void {
  const destination = markerPath(input.appDataPath);
  const record = readJson(destination);
  if (record?.profilePath !== path.win32.resolve(input.profilePath) ||
      record.toVersion !== input.toVersion) return;
  try { unlinkSync(destination); } catch { /* startup and failure recovery remain available */ }
}

/** Called before Electron selects userData and before the single-instance lock. */
export function consumeDesktopUpdateProfileHandoff(input: Readonly<{
  appDataPath: string;
  currentVersion: string;
  updatedLaunch: boolean;
  explicitProfilePath: string | null;
  nowMs?: number;
}>): string | null {
  if (!input.updatedLaunch || input.explicitProfilePath) return null;
  const destination = markerPath(input.appDataPath);
  const raw = readJson(destination);
  if (raw?.schema !== SCHEMA ||
      !localWindowsDirectory(raw.profilePath) ||
      typeof raw.fromVersion !== "string" ||
      raw.toVersion !== input.currentVersion ||
      typeof raw.startedAt !== "string") return null;
  const startedMs = Date.parse(raw.startedAt);
  const ageMs = (input.nowMs ?? Date.now()) - startedMs;
  if (!Number.isFinite(startedMs) || ageMs < -MAX_CLOCK_SKEW_MS ||
      ageMs > MAX_AGE_MS || !existsSync(raw.profilePath) ||
      !statSync(raw.profilePath).isDirectory()) return null;
  const record: Handoff = {
    schema: SCHEMA,
    profilePath: path.win32.resolve(raw.profilePath),
    fromVersion: raw.fromVersion,
    toVersion: input.currentVersion,
    startedAt: raw.startedAt,
  };
  if (!matchingJournal(record.profilePath, record)) return null;
  try { unlinkSync(destination); } catch { return null; }
  return record.profilePath;
}

/** Keep a restored profile eligible for the next signed update too. */
export function selectDesktopUpdateProfile(input: Parameters<
  typeof consumeDesktopUpdateProfileHandoff
>[0]): Readonly<{ path: string | null; customProfile: boolean }> {
  const selected = input.explicitProfilePath ??
    consumeDesktopUpdateProfileHandoff(input);
  return { path: selected, customProfile: selected !== null };
}
