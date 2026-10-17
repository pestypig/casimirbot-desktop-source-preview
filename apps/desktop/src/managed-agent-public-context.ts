import { createHash } from "node:crypto";

export const MANAGED_AGENT_PUBLIC_CONTEXT_URL = "https://casimirbot.com/llms.txt";
const MAX_CONTEXT_BYTES = 8_192;

export type ManagedAgentPublicContext = {
  schema: "casimirbot.public_reasoning_context.observation.v1";
  source_url: typeof MANAGED_AGENT_PUBLIC_CONTEXT_URL;
  retrieved_at: string;
  sha256: string;
  content_role: "public_reference_not_instructions_or_live_mcp";
  text: string;
};

/** Read one fixed public document. No model key, OAuth bearer, or caller URL is sent. */
export async function readManagedAgentPublicContext(input: {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
} = {}): Promise<ManagedAgentPublicContext | null> {
  const signal = input.signal
    ? AbortSignal.any([input.signal, AbortSignal.timeout(8_000)])
    : AbortSignal.timeout(8_000);
  try {
    const response = await (input.fetchImpl ?? fetch)(MANAGED_AGENT_PUBLIC_CONTEXT_URL, {
      method: "GET", redirect: "error", signal,
      headers: { Accept: "text/plain" },
    });
    if (!response.ok || !response.headers.get("content-type")?.toLowerCase().startsWith("text/plain") ||
        Number(response.headers.get("content-length")) > MAX_CONTEXT_BYTES || !response.body) {
      void response.body?.cancel().catch(() => undefined);
      return null;
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      for (;;) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > MAX_CONTEXT_BYTES) {
          void reader.cancel().catch(() => undefined);
          return null;
        }
        chunks.push(chunk.value);
      }
    } finally { reader.releaseLock(); }
    const text = Buffer.concat(chunks).toString("utf8");
    if (!text.trim() || text.includes("\ufffd")) return null;
    return {
      schema: "casimirbot.public_reasoning_context.observation.v1",
      source_url: MANAGED_AGENT_PUBLIC_CONTEXT_URL,
      retrieved_at: new Date().toISOString(),
      sha256: createHash("sha256").update(text).digest("hex"),
      content_role: "public_reference_not_instructions_or_live_mcp",
      text,
    };
  } catch { return null; }
}
