import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { ActiveDesktopAccount } from "./active-account-session";

export type NativeRoomInterpreterOutcome =
  | { kind: "completed"; text: string; providerSessionId: string }
  | { kind: "failed"; code: "provider_error" | "network_uncertain" | "account_changed" |
      "lease_revoked" | "context_changed" | "cancelled_before_send" };

export type NativeRoomInterpreterOutcomeResult =
  | { ok: true; state: "completed" | "failed"; replyText: string | null; failureCode: string | null }
  | { ok: false; code: "request_rejected" | "account_changed" | "outcome_unconfirmed" };

/** Native-main projection only. Caller may retry this exact receipt, never the provider turn. */
export async function recordNativeRoomInterpreterOutcome(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; requestId: string; leaseId: string;
  outcome: NativeRoomInterpreterOutcome;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch;
}): Promise<NativeRoomInterpreterOutcomeResult> {
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return { ok: false, code: "request_rejected" }; }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash || !input.desktopSecret ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(input.requestId) ||
      !/^room_interpreter_mcp_lease:[0-9a-f-]{36}$/iu.test(input.leaseId) ||
      (input.outcome.kind === "completed" &&
        (!input.outcome.text.trim() || input.outcome.text.length > 8_000 ||
          !/^[A-Za-z0-9_-]{1,160}$/u.test(input.outcome.providerSessionId))))
    return { ok: false, code: "request_rejected" };
  const sameAccount = async () => {
    const current = await input.readAccount().catch(() => null);
    return current?.sessionId === input.account.sessionId &&
      current?.profileId === input.account.profileId && current?.accountType === "developer";
  };
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  let response: Response;
  try {
    response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/interpreter-turn-outcome`, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(10_000),
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify({ request_id: input.requestId, lease_id: input.leaseId,
          outcome: input.outcome.kind === "completed"
            ? { kind: "completed", text: input.outcome.text,
              provider_session_id: input.outcome.providerSessionId }
            : { kind: "failed", code: input.outcome.code } }),
      });
  } catch { return { ok: false, code: "outcome_unconfirmed" }; }
  if (!response.ok) { await response.body?.cancel(); return { ok: false, code: "outcome_unconfirmed" }; }
  const body = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!await sameAccount()) return { ok: false, code: "account_changed" };
  if (body?.schema !== "helix.room_interpreter_turn_status.v1" ||
      body.request_id !== input.requestId || body.room_id !== input.roomId ||
      body.mission_authority !== false || body.program_action !== false ||
      (body.state !== "completed" && body.state !== "failed"))
    return { ok: false, code: "outcome_unconfirmed" };
  if (body.state === "completed") {
    const reply = body.reply as Record<string, unknown> | null;
    if (input.outcome.kind !== "completed" || reply?.content_role !== "room_interpreter_reply" ||
        reply.text !== input.outcome.text.trim() ||
        reply.provider_session_id !== input.outcome.providerSessionId ||
        typeof reply.result_sha256 !== "string" || !/^[a-f0-9]{64}$/iu.test(reply.result_sha256))
      return { ok: false, code: "outcome_unconfirmed" };
    return { ok: true, state: "completed", replyText: reply.text as string, failureCode: null };
  }
  if (body.reply !== null || typeof body.failure_code !== "string")
    return { ok: false, code: "outcome_unconfirmed" };
  return { ok: true, state: "failed", replyText: null, failureCode: body.failure_code };
}
