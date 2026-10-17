import { appendFileSync, existsSync, statSync, writeFileSync } from "node:fs";

const MAX_BYTES = 64 * 1024;
const MAX_PENDING_CHARS = 4_096;
const MARKER = /^\[helix\]\[(ask-runtime-fallback|external-turn-finalization|invalid-canonical-terminal-kind)\]\s+(\{.*\})/u;
const SAFE_ERROR_CLASS = /^(?:Error|TypeError|ReferenceError|RangeError|SyntaxError|object|string|number|boolean|undefined)$/u;
const SAFE_STACK_SITE = /^(?:dist\/service\.mjs|agi\.plan\.ts):\d{1,8}:\d{1,8}$/u;

type Stream = "stdout" | "stderr";
type RecordLike = Record<string, unknown>;

const asRecord = (value: unknown): RecordLike | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? value as RecordLike
    : null;

/** Keep only code-owned diagnostic fields; never persist prompt or exception text. */
const safeDiagnostic = (line: string): RecordLike | null => {
  const match = MARKER.exec(line);
  if (!match) return null;
  let payload: RecordLike | null = null;
  try {
    payload = asRecord(JSON.parse(match[2]));
  } catch {
    return null;
  }
  if (!payload) return null;
  const marker = match[1];
  if (marker === "ask-runtime-fallback") {
    const errorClass = payload.error_class;
    const stackSite = payload.stack_site;
    return {
      marker,
      error_class: typeof errorClass === "string" && SAFE_ERROR_CLASS.test(errorClass) ? errorClass : "unknown",
      stack_site: typeof stackSite === "string" && SAFE_STACK_SITE.test(stackSite.replaceAll("\\", "/"))
        ? stackSite.replaceAll("\\", "/")
        : null,
    };
  }
  if (marker === "external-turn-finalization") {
    const stage = payload.stage;
    const errorClass = payload.error_class;
    return {
      marker,
      stage: stage === "terminal_envelope" || stage === "turn_finalizer" ? stage : "unknown",
      error_class: typeof errorClass === "string" && SAFE_ERROR_CLASS.test(errorClass) ? errorClass : "unknown",
      prior_envelope: payload.prior_envelope === true,
      prior_envelope_turn_matches: payload.prior_envelope_turn_matches === true,
      prior_envelope_thread_matches: payload.prior_envelope_thread_matches === true,
      prior_summary: payload.prior_summary === true,
      prior_terminal_authority: payload.prior_terminal_authority === true,
      prior_grounding_authority: payload.prior_grounding_authority === true,
      prior_coverage_audit: payload.prior_coverage_audit === true,
    };
  }
  const kindType = payload.required_terminal_kind_type;
  const callerSite = payload.caller_site;
  const goalKind = payload.goal_kind_code;
  const answerScope = payload.answer_scope_code;
  const frameKeyCount = payload.frame_key_count;
  return {
    marker,
    required_terminal_kind_type: typeof kindType === "string" &&
      ["undefined", "object", "string", "number", "boolean"].includes(kindType)
      ? kindType
      : "unknown",
    required_terminal_kind_own: payload.required_terminal_kind_own === true,
    frame_key_count: typeof frameKeyCount === "number" && Number.isInteger(frameKeyCount) &&
      frameKeyCount >= 0 && frameKeyCount <= 100 ? frameKeyCount : null,
    goal_kind_code: typeof goalKind === "string" &&
      ["unknown", "model_only_concept", "calculator_solve", "calculator_live_source", "composite_goal", "other"].includes(goalKind)
      ? goalKind : "other",
    answer_scope_code: typeof answerScope === "string" &&
      ["model_only", "current_turn_action", "failure", "pending_request", "other"].includes(answerScope)
      ? answerScope : "other",
    caller_site: typeof callerSite === "string" && SAFE_STACK_SITE.test(callerSite.replaceAll("\\", "/"))
      ? callerSite.replaceAll("\\", "/")
      : null,
  };
};

export const createHelixAskDiagnosticJournal = (filePath: string) => {
  const pending: Record<Stream, string> = { stdout: "", stderr: "" };
  const append = (stream: Stream, chunk: string): void => {
    const combined = pending[stream] + chunk;
    const lines = combined.split(/\r?\n/u);
    pending[stream] = lines.pop()?.slice(-MAX_PENDING_CHARS) ?? "";
    for (const line of lines) {
      const diagnostic = safeDiagnostic(line);
      if (!diagnostic) continue;
      try {
        if (existsSync(filePath) && statSync(filePath).size >= MAX_BYTES) {
          writeFileSync(filePath, "", { mode: 0o600 });
        }
        appendFileSync(filePath, `${new Date().toISOString()} ${JSON.stringify(diagnostic)}\n`, { mode: 0o600 });
      } catch {
        // A diagnostic cannot interrupt the service or the desktop host.
      }
    }
  };
  return { append };
};
