import crypto from "node:crypto";
import { closeSync, existsSync, fstatSync, fsyncSync, mkdirSync, readdirSync,
  openSync, readFileSync, writeSync } from "node:fs";
import path from "node:path";

type BudgetState = Readonly<{ remainingCalls: number; settledMicros: number;
  heldMicros: number; blocked: boolean }>;
type Identity = Readonly<{ requestId: string; profileRef: string; deviceRef: string;
  maximumMicros: number; maxCalls: number; rateRevision: string;
  expiresAtMs: number }>;
type Row = Identity & BudgetState & Readonly<{ schema: "casimir.setup_contract_responses_budget.v2";
  sequence: number; stopped: boolean; previousChecksum: string | null;
  checksum: string }>;
export type ResponsesContinuationLedger = Readonly<{
  state: BudgetState; expiresAtMs: number;
  persist: (next: BudgetState) => boolean;
  stop: () => boolean;
  close: () => void;
}>;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
const hash = /^[a-f0-9]{64}$/u;
const maxBytes = 16 * 1024 * 1024;
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
const checksum = (row: Omit<Row, "checksum">): string =>
  crypto.createHash("sha256").update(JSON.stringify(row)).digest("hex");
const exactIdentity = (row: Row, value: Identity): boolean =>
  row.requestId === value.requestId && row.profileRef === value.profileRef &&
  row.deviceRef === value.deviceRef && row.maximumMicros === value.maximumMicros &&
  row.maxCalls === value.maxCalls && row.rateRevision === value.rateRevision &&
  row.expiresAtMs <= value.expiresAtMs;
const validBudget = (row: Row): boolean =>
  integer(row.maximumMicros, 1, 10_000_000) &&
  integer(row.expiresAtMs, 1, Number.MAX_SAFE_INTEGER) &&
  integer(row.maxCalls, 1, 5_000) &&
  integer(row.remainingCalls, 0, row.maxCalls) &&
  integer(row.settledMicros, 0, row.maximumMicros) &&
  integer(row.heldMicros, 0, row.maximumMicros - row.settledMicros) &&
  typeof row.blocked === "boolean" && typeof row.stopped === "boolean";
const parseJournal = (text: string, identity: Identity): Row | null => {
  if (!text.endsWith("\n") || text.length > maxBytes) return null;
  const lines = text.slice(0, -1).split("\n");
  if (!lines.length || lines.length > 30_000) return null;
  let previous: Row | null = null;
  for (const line of lines) {
    let row: Row;
    try { row = JSON.parse(line) as Row; } catch { return null; }
    if (!row || row.schema !== "casimir.setup_contract_responses_budget.v2" ||
        !exactIdentity(row, identity) || !validBudget(row) ||
        !integer(row.sequence, 0, 30_000) ||
        row.sequence !== (previous?.sequence ?? -1) + 1 ||
        row.previousChecksum !== (previous?.checksum ?? null) ||
        !hash.test(row.checksum)) return null;
    const { checksum: claimed, ...withoutChecksum } = row;
    if (checksum(withoutChecksum) !== claimed ||
        (previous && (row.remainingCalls > previous.remainingCalls ||
          row.expiresAtMs !== previous.expiresAtMs ||
          row.settledMicros < previous.settledMicros ||
          (previous.blocked && !row.blocked) ||
          (previous.stopped && !row.stopped)))) return null;
    previous = row;
  }
  return previous;
};

/** The native process fsyncs each state before it may dispatch a model call.
 * An unfinished hold, a damaged journal, a prior Stop, or an old one-shot
 * issuance all fail closed after restart. This never grants an OAuth scope. */
export function openResponsesContinuationLedger(userDataPath: string,
  identity: Identity, nowMs = Date.now()): ResponsesContinuationLedger | null {
  if (!uuid.test(identity.requestId) || !identity.profileRef || !identity.deviceRef ||
      !identity.rateRevision ||
      !integer(identity.expiresAtMs, nowMs + 60_000, nowMs + 7_200_000) ||
      !integer(identity.maximumMicros, 1, 10_000_000) ||
      !integer(identity.maxCalls, 1, 5_000)) return null;
  const directory = path.join(userDataPath, "state", "setup-contract-responses-grants");
  const base = identity.requestId.toLowerCase();
  const file = path.join(directory, `${base}.continuation.jsonl`);
  // A v1 marker means that the original budget ran in memory. Its spend is
  // unknowable after restart, so it cannot be promoted into v2.
  if (existsSync(path.join(directory, `${base}.json`))) return null;
  let fd: number | null = null;
  try {
    mkdirSync(directory, { recursive: true });
    try { fd = openSync(file, "wx", 0o600); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") return null;
      fd = openSync(file, "a+");
    }
    let current: Row;
    const size = fstatSync(fd).size;
    if (size === 0) {
      current = { ...identity, schema: "casimir.setup_contract_responses_budget.v2",
        sequence: 0, remainingCalls: identity.maxCalls, settledMicros: 0,
        heldMicros: 0, blocked: false, stopped: false,
        previousChecksum: null, checksum: "" };
      current = { ...current, checksum: checksum((({ checksum: _, ...rest }) => rest)(current)) };
      const line = `${JSON.stringify(current)}\n`;
      if (writeSync(fd, line) !== Buffer.byteLength(line)) throw Error("budget_journal_short_write");
      fsyncSync(fd);
    } else {
      if (size > maxBytes) throw Error("budget_journal_oversize");
      const parsed = parseJournal(readFileSync(file, "utf8"), identity);
      if (!parsed) throw Error("budget_journal_invalid");
      current = parsed;
    }
    if (current.expiresAtMs <= nowMs || current.stopped || current.blocked ||
        current.heldMicros > 0 ||
        current.remainingCalls < 1 || current.settledMicros >= current.maximumMicros) {
      closeSync(fd); return null;
    }
    let knownBytes = fstatSync(fd).size;
    const handle = fd;
    let closed = false;
    const append = (next: BudgetState, stopped: boolean): boolean => {
      if (closed || current.stopped || (current.blocked && !stopped) ||
          !integer(next.remainingCalls, 0, current.remainingCalls) ||
          !integer(next.settledMicros, current.settledMicros, current.maximumMicros) ||
          !integer(next.heldMicros, 0, current.maximumMicros - next.settledMicros) ||
          typeof next.blocked !== "boolean" ||
          (current.blocked && !next.blocked) ||
          Date.now() >= current.expiresAtMs) return false;
      const rowWithoutChecksum: Omit<Row, "checksum"> = {
        requestId: current.requestId, profileRef: current.profileRef,
        deviceRef: current.deviceRef, maximumMicros: current.maximumMicros,
        maxCalls: current.maxCalls, rateRevision: current.rateRevision,
        expiresAtMs: current.expiresAtMs, ...next,
        schema: "casimir.setup_contract_responses_budget.v2",
        sequence: current.sequence + 1, stopped,
        previousChecksum: current.checksum,
      };
      const row: Row = { ...rowWithoutChecksum,
        checksum: checksum(rowWithoutChecksum) };
      const line = `${JSON.stringify(row)}\n`;
      if (knownBytes + Buffer.byteLength(line) > maxBytes) return false;
      try {
        if (fstatSync(handle).size !== knownBytes) return false;
        if (writeSync(handle, line) !== Buffer.byteLength(line)) return false;
        fsyncSync(handle);
        knownBytes += Buffer.byteLength(line);
        current = row;
        return true;
      } catch { return false; }
    };
    return { state: { remainingCalls: current.remainingCalls,
      settledMicros: current.settledMicros, heldMicros: current.heldMicros,
      blocked: current.blocked }, expiresAtMs: current.expiresAtMs,
    persist: next => append(next, false),
    stop: () => append({ remainingCalls: current.remainingCalls,
      settledMicros: current.settledMicros, heldMicros: current.heldMicros,
      blocked: current.blocked }, true),
    close: () => { if (!closed) { closed = true; closeSync(handle); } } };
  } catch {
    if (fd !== null) try { closeSync(fd); } catch { /* no authority on failure */ }
    return null;
  }
}

/** The owner can stop an approved Responses grant before the broker reopens it
 * after a restart. Stop every still-eligible ledger for this local identity. */
export function stopResponsesContinuationLedgers(userDataPath: string,
  profileRef: string, deviceRef: string, nowMs = Date.now()): boolean {
  if (!profileRef || !deviceRef) return false;
  const directory = path.join(userDataPath, "state", "setup-contract-responses-grants");
  if (!existsSync(directory)) return true;
  try {
    for (const name of readdirSync(directory)) {
      if (!/^[0-9a-f-]{36}\.continuation\.jsonl$/iu.test(name)) continue;
      const file = path.join(directory, name);
      const journal = readFileSync(file, "utf8");
      if (!journal.endsWith("\n") || journal.length > maxBytes) return false;
      let identity: Identity;
      try { identity = JSON.parse(journal.slice(0, journal.indexOf("\n"))) as Identity; }
      catch { return false; }
      if (identity.profileRef !== profileRef || identity.deviceRef !== deviceRef) continue;
      const current = parseJournal(journal, identity);
      if (!current || current.requestId.toLowerCase() !==
          name.slice(0, 36).toLowerCase()) return false;
      // Expired, exhausted, blocked, or unfinished grants already fail closed.
      if (current.stopped || current.expiresAtMs < nowMs + 60_000 ||
          current.remainingCalls < 1 || current.settledMicros >= current.maximumMicros ||
          current.blocked || current.heldMicros > 0) continue;
      const ledger = openResponsesContinuationLedger(userDataPath, identity, nowMs);
      if (!ledger) return false;
      try { if (!ledger.stop()) return false; }
      finally { ledger.close(); }
    }
    return true;
  } catch { return false; }
}
