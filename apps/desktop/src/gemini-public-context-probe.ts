import type { PublicContextMcpToolName } from "../../../shared/desktop-live-connection";

const API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const PUBLIC_MCP_URL = "https://casimirbot.com/mcp/public-context";
const MODEL = "gemini-3.8-flash";
const QUESTION = "Can fermions and bosons occupy the same space?";
const THEORY_TOOL: PublicContextMcpToolName = "casimir_theory_badges_reflect";
const MAX_RESPONSE_BYTES = 131_072;

export type GeminiPublicContextProbeTurn = Readonly<{
  answer: string;
  status: string;
  toolCalls: PublicContextMcpToolName[];
  toolResults: PublicContextMcpToolName[];
}>;
export type GeminiPublicContextProbeComparison = Readonly<{
  model: string;
  question: string;
  baseline: GeminiPublicContextProbeTurn;
  withContext: GeminiPublicContextProbeTurn;
}>;
export type GeminiPublicContextProbeOutcome =
  | { ok: true; comparison: GeminiPublicContextProbeComparison }
  | { ok: false; code: "authentication_failed" | "permission_denied" | "rate_limited" |
      "provider_error" | "network_error" | "invalid_response" | "interrupted";
      providerHttpStatus?: number; completedBaseline?: GeminiPublicContextProbeTurn };
type GeminiPublicContextProbeFailure = Extract<GeminiPublicContextProbeOutcome, { ok: false }>;

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

async function boundedJson(response: Response): Promise<unknown> {
  if (!response.body) throw Error("missing_body");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES) throw Error("response_too_large");
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => undefined); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function projectInteraction(value: unknown, key: string): GeminiPublicContextProbeTurn | null {
  const interaction = record(value);
  if (!interaction || !Array.isArray(interaction.steps) || typeof interaction.status !== "string") return null;
  const toolCalls: PublicContextMcpToolName[] = [];
  const toolResults: PublicContextMcpToolName[] = [];
  let answer = "";
  for (const rawStep of interaction.steps) {
    const step = record(rawStep);
    if (!step) continue;
    if ((step.type === "mcp_server_tool_call" || step.type === "mcp_server_tool_result") &&
        step.name === THEORY_TOOL && step.server_name === "casimirbot_public_context") {
      const list = step.type === "mcp_server_tool_call" ? toolCalls : toolResults;
      if (!list.includes(THEORY_TOOL)) list.push(THEORY_TOOL);
    }
    if (step.type !== "model_output" || !Array.isArray(step.content)) continue;
    for (const rawPart of step.content) {
      const part = record(rawPart);
      if (part?.type === "text" && typeof part.text === "string") answer += part.text;
    }
  }
  return { answer: answer.slice(0, 4_000).replaceAll(key, "[redacted]"),
    status: interaction.status.slice(0, 40), toolCalls, toolResults };
}

async function oneTurn(input: { key: string; withContext: boolean; fetchImpl: typeof fetch;
  signal: AbortSignal }): Promise<GeminiPublicContextProbeFailure | GeminiPublicContextProbeTurn> {
  const body = {
    model: MODEL, input: QUESTION, store: false,
    generation_config: { max_output_tokens: 900, thinking_level: "low" },
    ...(input.withContext ? { tools: [{ type: "mcp_server", name: "casimirbot_public_context",
      url: PUBLIC_MCP_URL, allowed_tools: { mode: "auto", tools: [THEORY_TOOL] } }] } : {}),
  };
  let response: Response;
  try {
    response = await input.fetchImpl(API_URL, { method: "POST", redirect: "error",
      headers: { "content-type": "application/json", "x-goog-api-key": input.key },
      body: JSON.stringify(body), signal: input.signal });
  } catch { return { ok: false, code: input.signal.aborted ? "interrupted" : "network_error" }; }
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    return { ok: false, code: response.status === 401 ? "authentication_failed" :
      response.status === 403 ? "permission_denied" : response.status === 429 ? "rate_limited" : "provider_error",
      providerHttpStatus: response.status };
  }
  try {
    const turn = projectInteraction(await boundedJson(response), input.key);
    return turn ?? { ok: false, code: "invalid_response" };
  } catch { return { ok: false, code: input.signal.aborted ? "interrupted" : "invalid_response" }; }
}

/** Fixed developer diagnostic. The saved key is read and used only by the desktop main process. */
export async function probeGeminiPublicContext(input: { key: string; fetchImpl?: typeof fetch;
  signal?: AbortSignal }): Promise<GeminiPublicContextProbeOutcome> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const signal = input.signal ?? AbortSignal.timeout(120_000);
  const baseline = await oneTurn({ key: input.key, withContext: false, fetchImpl, signal });
  if ("ok" in baseline) return baseline;
  if (baseline.status !== "completed" || !baseline.answer) return { ok: false, code: "invalid_response" };
  const withContext = await oneTurn({ key: input.key, withContext: true, fetchImpl, signal });
  if ("ok" in withContext) return { ...withContext, completedBaseline: baseline };
  if (withContext.status !== "completed" || !withContext.answer) return { ok: false,
    code: "invalid_response", completedBaseline: baseline };
  return { ok: true, comparison: { model: MODEL, question: QUESTION, baseline, withContext } };
}
