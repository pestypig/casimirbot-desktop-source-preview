/** Native-only Agents API qualification. Credentials never cross the IPC boundary. */
export type ManagedAgentProbe = {
  ok: boolean;
  code: "agent_chat_confirmed" | "agents_permission_denied" | "authentication_failed" |
    "rate_limited" | "network_error" | "provider_error" | "agent_incomplete";
  cleanupConfirmed?: boolean;
};
const base = "https://api.openai.com/v1/agents/sessions";
const sessionPattern = /^[A-Za-z0-9_-]{1,160}$/;

export async function probeManagedAgent(input: { key: string; fetchImpl?: typeof fetch; signal?: AbortSignal }): Promise<ManagedAgentProbe> {
  const fetcher = input.fetchImpl ?? fetch;
  const headers = { Authorization: `Bearer ${input.key}`, "OpenAI-Beta": "agents=v1", "Content-Type": "application/json" };
  let sessionId: string | undefined;
  let completed = false;
  let textSeen = false;
  let result: ManagedAgentProbe = { ok: false, code: "agent_incomplete" };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  const signal = input.signal ? AbortSignal.any([controller.signal, input.signal]) : controller.signal;
  try {
    const response = await fetcher(base, {
      method: "POST", headers, redirect: "error", signal,
      body: JSON.stringify({
        agent: { model: "gpt-6-astra", instructions: "Reply with the single word READY. Do not use tools.", tools: [], reasoning: { effort: "low" } },
        environment: { type: "none" }, input: "Connection check. Reply READY.", stream: true,
      }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return { ok: false, code: response.status === 401 ? "authentication_failed" :
        response.status === 403 ? "agents_permission_denied" : response.status === 429 ? "rate_limited" : "provider_error" };
    }
    if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
      await response.body?.cancel();
      return { ok: false, code: "provider_error" };
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let pending = "", totalBytes = 0;
    try {
      read: while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        totalBytes += chunk.value.byteLength;
        if (totalBytes > 1024 * 1024) break;
        pending = (pending + decoder.decode(chunk.value, { stream: true })).replace(/\r\n/g, "\n");
        let end: number;
        while ((end = pending.indexOf("\n\n")) >= 0) {
          const frame = pending.slice(0, end); pending = pending.slice(end + 2);
          const data = frame.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n");
          if (!data || data === "[DONE]") continue;
          const event = JSON.parse(data);
          const candidate = event.session?.id ?? event.session_id;
          if (typeof candidate === "string" && sessionPattern.test(candidate)) {
            if (sessionId && sessionId !== candidate) throw Error("session_mismatch");
            sessionId = candidate;
          }
          if (event.type === "agent.session.turn.output_text.done" && typeof event.text === "string" && event.text.trim()) textSeen = true;
          if (event.type === "agent.session.turn.completed" && event.turn?.subagent_id === null) { completed = true; break read; }
          if (["error", "agent.session.failed", "agent.session.environment.failed", "agent.session.requires_action", "agent.session.turn.failed", "agent.session.turn.cancelled"].includes(event.type)) break read;
        }
      }
    } finally { await reader.cancel().catch(() => undefined); }
    result = completed && textSeen && sessionId ? { ok: true, code: "agent_chat_confirmed" } : { ok: false, code: "agent_incomplete" };
  } catch { result = { ok: false, code: "network_error" }; }
  finally {
    clearTimeout(timer);
    if (sessionId) {
      if (!completed) await fetcher(`${base}/${sessionId}/events`, {
        method: "POST", headers, redirect: "error", signal: AbortSignal.timeout(5000),
        body: JSON.stringify({ events: [{ type: "agent.session.input.cancel" }] }),
      }).then(r => r.body?.cancel()).catch(() => undefined);
      result.cleanupConfirmed = await fetcher(`${base}/${sessionId}`, {
        method: "DELETE", headers, redirect: "error", signal: AbortSignal.timeout(5000),
      }).then(async r => { await r.body?.cancel(); return r.ok; }).catch(() => false);
    }
  }
  return result;
}
