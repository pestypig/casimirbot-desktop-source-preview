import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const STARTUP_LOG_MAX_BYTES = 256 * 1_024;
const STARTUP_LOG_TAIL_BYTES = STARTUP_LOG_MAX_BYTES / 2;

export type StartupJournal = {
  filePath: string;
  bytesWritten: number;
};

export const sanitizeServiceLog = (value: string, secret: string): string =>
  value.replaceAll(secret, "[desktop-session-redacted]").slice(0, 2_000);

export const createStartupJournal = (userDataPath: string): StartupJournal => {
  const logsRoot = path.join(userDataPath, "logs");
  mkdirSync(logsRoot, { recursive: true });
  const filePath = path.join(logsRoot, "desktop-service-startup.log");
  if (existsSync(filePath)) {
    try {
      copyFileSync(filePath, path.join(logsRoot, "desktop-service-startup.previous.log"));
    } catch {
      // A failed diagnostic copy must not prevent the desktop from starting.
    }
  }
  const opening = `[${new Date().toISOString()}] [desktop-host] starting service\n`;
  writeFileSync(filePath, opening, { encoding: "utf8", mode: 0o600 });
  return { filePath, bytesWritten: Buffer.byteLength(opening) };
};

export const appendStartupJournal = (
  journal: StartupJournal,
  level: "stdout" | "stderr" | "host",
  value: string,
  secret: string,
): void => {
  const sanitized = sanitizeServiceLog(value, secret).trimEnd();
  if (!sanitized) return;
  const entry = `[${new Date().toISOString()}] [${level}] ${sanitized}\n`;
  try {
    const entryBytes = Buffer.from(entry).subarray(0, STARTUP_LOG_MAX_BYTES);
    if (journal.bytesWritten + entryBytes.byteLength > STARTUP_LOG_MAX_BYTES) {
      const current = readFileSync(journal.filePath);
      const tail = current.subarray(Math.max(0, current.byteLength - STARTUP_LOG_TAIL_BYTES));
      const firstLineEnd = tail.indexOf(10);
      const retained = firstLineEnd < 0 ? Buffer.alloc(0) : tail.subarray(firstLineEnd + 1);
      writeFileSync(journal.filePath, retained, { mode: 0o600 });
      journal.bytesWritten = retained.byteLength;
    }
    const bounded = entryBytes.subarray(0, STARTUP_LOG_MAX_BYTES - journal.bytesWritten);
    appendFileSync(journal.filePath, bounded);
    journal.bytesWritten += bounded.byteLength;
  } catch {
    journal.bytesWritten = STARTUP_LOG_MAX_BYTES;
  }
};

export const recordUnexpectedServiceExit = (
  journal: StartupJournal,
  input: { code: number | null; signal: string | null; pid: number | undefined },
  secret: string,
): string => {
  const filePath = path.join(path.dirname(journal.filePath), "desktop-service-exit.json");
  const receipt = {
    schema: "casimir_desktop_service_exit/1",
    occurredAt: new Date().toISOString(),
    code: input.code,
    signal: input.signal,
    pid: input.pid ?? null,
  };
  appendStartupJournal(journal, "host", `unexpected service exit code=${input.code ?? "none"} signal=${input.signal ?? "none"}`, secret);
  try {
    writeFileSync(filePath, `${JSON.stringify(receipt)}\n`, { encoding: "utf8", mode: 0o600 });
  } catch {
    // The native error dialog still reports the exit if diagnostics cannot be written.
  }
  return filePath;
};
