import { appendFileSync, existsSync, statSync, writeFileSync } from "node:fs";

const MAX_BYTES = 64 * 1024;
const SAFE_EVENT = /^(?:panel_read:(?:account_before|target_before|reader|account_after|target_after):codex_mirror_[a-z0-9_]{1,80}|closed:(?:[a-z_]{1,60}|(?:poll|show):(?:codex_mirror_[a-z0-9_]{1,80}|authorization_or_source_unavailable)))$/u;

/** Private, bounded, code-only journal. The general startup log can fill up
 * before a later mirror failure; never write provider text or task content. */
export function appendCodexMirrorDiagnostic(filePath: string, event: string): void {
  if (!SAFE_EVENT.test(event)) return;
  try {
    if (existsSync(filePath) && statSync(filePath).size >= MAX_BYTES) {
      writeFileSync(filePath, "", { mode: 0o600 });
    }
    appendFileSync(filePath, `${new Date().toISOString()} ${event}\n`, { mode: 0o600 });
  } catch {
    // Diagnostics must not interrupt a consent or conversation read.
  }
}
