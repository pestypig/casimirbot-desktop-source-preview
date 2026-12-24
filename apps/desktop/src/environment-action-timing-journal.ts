import { appendFileSync, existsSync, statSync, writeFileSync } from "node:fs";

const MAX_BYTES = 512 * 1_024;
const MAX_PENDING_CHARS = 8_192;
type Stream = "stdout" | "stderr";

const integerField = (line: string, key: string): number | null => {
  const match = new RegExp(`(?:^|[; (])${key}=(\\d{1,12})(?=[;)])`, "u").exec(line);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isSafeInteger(value) ? value : null;
};

const elapsed = (line: string, marker: string): number | null => {
  const match = new RegExp(`^\\[${marker}\\] (?:local pg-mem snapshot|strict local snapshot barrier) took (\\d{1,12})ms`, "u").exec(line);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isSafeInteger(value) ? value : null;
};

/** Retain only code-owned timing fields, never stored rows or log prose. */
const timingRecord = (line: string): Record<string, string | number | boolean | null> | null => {
  if (line.startsWith("[db] local pg-mem snapshot took ")) {
    const elapsedMs = elapsed(line, "db");
    const refreshed = /refreshed (\d{1,6})\/(\d{1,6}) tables/u.exec(line);
    const strict = /(?:^|[; (])strict=(true|false)\)$/u.exec(line);
    const keys = ["dirty", "required", "collect_compact_ms", "serialize_write_rename_ms",
      "bytes", "serialize_ms", "active_sync_verify_ms", "recovery_copy_sync_verify_ms", "rename_ms"] as const;
    const values = keys.map((key) => integerField(line, key));
    if (elapsedMs === null || !refreshed || !strict || values.some((value) => value === null)) return null;
    return {
      marker: "local_snapshot",
      elapsed_ms: elapsedMs,
      refreshed_tables: Number(refreshed[1]),
      total_tables: Number(refreshed[2]),
      dirty_tables: values[0],
      required_tables: values[1],
      collect_compact_ms: values[2],
      serialize_write_rename_ms: values[3],
      bytes: values[4],
      serialize_ms: values[5],
      active_sync_verify_ms: values[6],
      recovery_copy_sync_verify_ms: values[7],
      rename_ms: values[8],
      max_timer_gap_ms: integerField(line, "max_timer_gap_ms"),
      longest_page_ms: integerField(line, "longest_page_ms"),
      fallback_ms: integerField(line, "fallback_ms"),
      strict: strict[1] === "true",
    };
  }
  if (line.startsWith("[db] strict local snapshot barrier took ")) {
    const elapsedMs = elapsed(line, "db");
    const writerWaitMs = integerField(line, "writer_wait_ms");
    const snapshotMs = integerField(line, "snapshot_ms");
    const requiredTables = integerField(line, "required_tables");
    if ([elapsedMs, writerWaitMs, snapshotMs, requiredTables].some((value) => value === null)) return null;
    return { marker: "strict_barrier", elapsed_ms: elapsedMs, writer_wait_ms: writerWaitMs,
      snapshot_ms: snapshotMs, required_tables: requiredTables };
  }
  if (line.startsWith("[environment-action] slow result receipt ")) {
    const phase = /\(phase=(authentication|broker|response);/u.exec(line)?.[1];
    const totalMs = integerField(line, "total_ms");
    const field = (key: string): number | null | undefined =>
      new RegExp(`(?:^|[; (])${key}=pending(?=[;)])`, "u").test(line) ? null : integerField(line, key) ?? undefined;
    const authenticationMs = field("authentication_ms");
    const brokerMs = field("broker_ms");
    const responseMs = field("response_ms");
    if (!phase || totalMs === null || authenticationMs === undefined || brokerMs === undefined || responseMs === undefined) return null;
    return { marker: "action_result_receipt", phase, total_ms: totalMs,
      authentication_ms: authenticationMs, broker_ms: brokerMs, response_ms: responseMs };
  }
  return null;
};

export const createEnvironmentActionTimingJournal = (filePath: string) => {
  const pending: Record<Stream, string> = { stdout: "", stderr: "" };
  const append = (stream: Stream, chunk: string): void => {
    const lines = (pending[stream] + chunk).split(/\r?\n/u);
    pending[stream] = lines.pop()?.slice(-MAX_PENDING_CHARS) ?? "";
    for (const line of lines) {
      const record = timingRecord(line);
      if (!record) continue;
      try {
        if (existsSync(filePath) && statSync(filePath).size >= MAX_BYTES) {
          writeFileSync(filePath, "", { mode: 0o600 });
        }
        appendFileSync(filePath, `${new Date().toISOString()} ${JSON.stringify(record)}\n`, { mode: 0o600 });
      } catch {
        // Diagnostic persistence must not interrupt the desktop service.
      }
    }
  };
  return { append };
};
