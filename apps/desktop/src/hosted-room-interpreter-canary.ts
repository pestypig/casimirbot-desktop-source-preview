/** Native-only, single-turn hosted interpreter dispatch. No renderer may receive
 * the room lease, released message text, OpenAI key, or provider session ID. */
import { z } from "zod";
import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { hostedRoomInterpreterClaimReceiptSchema } from "../../../shared/hosted-room-interpreter-claim";
import { hostedRoomInterpreterPreflightReceiptSchema } from "../../../shared/hosted-room-interpreter-preflight";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import type { LiveConnectionResult } from "../../../shared/desktop-live-connection";
import type { ActiveDesktopAccount } from "./active-account-session";
import { checkRoomInterpreterMcpLease, deleteManagedConversation,
  roomInterpreterMcpUrlForAuthority, startAdmittedRoomInterpreterConversation } from "./managed-agent-conversation";

export const hostedRoomInterpreterLeaseSchema = z.object({
  schema: z.literal("helix.room_interpreter_mcp_lease.v1"),
  room_id: z.string().regex(ROOM_INTERPRETER_ROOM_ID_PATTERN),
  interpreter_session_id: z.string().regex(/^room_interpreter:[0-9a-f-]{36}$/iu),
  generation: z.number().int().positive(),
  lease_id: z.string().regex(/^room_interpreter_mcp_lease:[0-9a-f-]{36}$/iu),
  expires_at: z.string().datetime(),
  bearer_token: z.string().regex(/^cb_room_int_mcp_[A-Za-z0-9_-]{43}$/u),
  room_authority: z.string().url(),
  allowed_tools: z.tuple([z.literal("helix_room_interpreter_status")]),
  model_input: z.literal(false), provider_calls: z.literal(0),
});
const outcomeSchema = z.object({
  schema: z.literal("helix.room_interpreter_turn_status.v1"),
  room_id: z.string().regex(ROOM_INTERPRETER_ROOM_ID_PATTERN),
  request_id: z.string().regex(/^room_interpreter_turn:[0-9a-f-]{36}$/iu),
  state: z.enum(["completed", "failed"]),
  mission_authority: z.literal(false), program_action: z.literal(false),
  reply: z.unknown().nullable(), failure_code: z.string().nullable(),
});

export type HostedRoomInterpreterCanaryResult = { ok: boolean;
  code: "completed" | "request_rejected" | "account_changed" | "missing_key" |
    "lease_unconfirmed" | "mcp_unavailable" | "claim_unconfirmed" |
    "context_changed" | "provider_failed" | "outcome_unconfirmed";
  requestId: string; providerCalls: 0 | 1 };

/** The renderer sees only delivery risk, never room input or provider state. */
export function projectHostedRoomInterpreterCanaryResult(
  turn: HostedRoomInterpreterCanaryResult,
): LiveConnectionResult {
  return { ok: turn.ok, code: turn.ok ? "room_hosted_interpreter_completed" :
    turn.code === "missing_key" ? "missing_key" :
      turn.code === "account_changed" ? "account_changed" :
        "room_hosted_interpreter_unconfirmed",
    providerRequestMayHaveBeenSent: turn.providerCalls === 1 };
}

export async function runHostedRoomInterpreterCanary(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; interpreterSessionId: string; generation: number; requestId: string;
  keyForProfile: () => string | null;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch; signal?: AbortSignal;
}): Promise<HostedRoomInterpreterCanaryResult> {
  const result = (code: HostedRoomInterpreterCanaryResult["code"], providerCalls: 0 | 1 = 0) =>
    ({ ok: code === "completed", code, requestId: input.requestId, providerCalls });
  let origin: URL;
  try { origin = new URL(input.origin); } catch { return result("request_rejected"); }
  if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
      origin.pathname !== "/" || origin.search || origin.hash || !input.desktopSecret ||
      input.account.accountType !== "developer" ||
      !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
      !/^room_interpreter:[0-9a-f-]{36}$/iu.test(input.interpreterSessionId) ||
      !Number.isSafeInteger(input.generation) || input.generation < 1 ||
      !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(input.requestId))
    return result("request_rejected");
  const key = input.keyForProfile();
  if (!key) return result("missing_key");
  const sameAccount = async () => {
    const current = await input.readAccount().catch(() => null);
    return !input.signal?.aborted && current?.sessionId === input.account.sessionId &&
      current?.profileId === input.account.profileId && current?.accountType === "developer" &&
      input.keyForProfile() === key;
  };
  if (!await sameAccount()) return result("account_changed");
  const post = async (body: object, honorAbort = true): Promise<unknown> => {
    const timeout = AbortSignal.timeout(10_000);
    const signal = honorAbort && input.signal
      ? AbortSignal.any([input.signal, timeout])
      : timeout;
    const response = await (input.fetchImpl ?? fetch)(
      `${origin.origin}/api/agi/realtime/rooms/${encodeURIComponent(input.roomId)}/hosted-interpreter-exchange`, {
        method: "POST", redirect: "error", signal,
        headers: { Accept: "application/json", "Content-Type": "application/json",
          "X-Casimir-Desktop-Session": input.desktopSecret,
          [DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER]: input.account.sessionId },
        body: JSON.stringify(body),
      });
    if (!response.ok) { await response.body?.cancel(); throw Error("exchange_rejected"); }
    return response.json();
  };
  let lease: z.infer<typeof hostedRoomInterpreterLeaseSchema>;
  try { lease = hostedRoomInterpreterLeaseSchema.parse(await post({ operation: "lease",
    interpreter_session_id: input.interpreterSessionId, generation: input.generation })); }
  catch { return result("lease_unconfirmed"); }
  if (!await sameAccount() || lease.room_id !== input.roomId ||
      lease.interpreter_session_id !== input.interpreterSessionId ||
      lease.generation !== input.generation) return result("account_changed");
  const mcpUrl = roomInterpreterMcpUrlForAuthority(lease.room_authority);
  if (!mcpUrl || Date.parse(lease.expires_at) <= Date.now() + 30_000)
    return result("lease_unconfirmed");
  const leaseScope = { roomId: input.roomId, interpreterSessionId: input.interpreterSessionId,
    generation: input.generation, expiresAt: lease.expires_at };
  if (!await checkRoomInterpreterMcpLease({ mcpUrl, leaseToken: lease.bearer_token,
    leaseScope, fetchImpl: input.fetchImpl, signal: input.signal })) return result("mcp_unavailable");
  if (!await sameAccount()) return result("account_changed");
  let claim: z.infer<typeof hostedRoomInterpreterClaimReceiptSchema>["claim"];
  try { claim = hostedRoomInterpreterClaimReceiptSchema.shape.claim.parse(await post({
    operation: "claim", request_id: input.requestId, lease: {
      room_id: lease.room_id, interpreter_session_id: lease.interpreter_session_id,
      generation: lease.generation, lease_id: lease.lease_id, expires_at: lease.expires_at,
    },
  })); } catch { return result("claim_unconfirmed"); }
  if (claim.request_id !== input.requestId || claim.lease_id !== lease.lease_id ||
      claim.turn.room_id !== input.roomId) return result("claim_unconfirmed");
  let outcome: { kind: "completed"; text: string; providerSessionId: string } |
    { kind: "failed"; code: "account_changed" | "context_changed" | "provider_error" |
      "network_uncertain" | "cancelled_before_send" };
  let providerCalls: 0 | 1 = 0;
  let providerSessionToDelete: string | null = null;
  if (!await sameAccount()) outcome = { kind: "failed", code: "account_changed" };
  else {
    try {
      const preflight = hostedRoomInterpreterPreflightReceiptSchema.shape.preflight.parse(await post({
        operation: "preflight", request_id: input.requestId, lease_id: lease.lease_id,
        claim_expires_at: claim.claim_expires_at,
      }));
      if (preflight.request_id !== input.requestId || preflight.lease_id !== lease.lease_id ||
          preflight.context_current !== true || !await sameAccount()) throw Error("context_changed");
      const answer = await startAdmittedRoomInterpreterConversation({ key,
        ownerProfileId: input.account.profileId, turn: claim.turn,
        mcpUrl, leaseToken: lease.bearer_token, leaseScope,
        claimScope: { requestId: input.requestId, roomId: input.roomId,
          interpreterSessionId: input.interpreterSessionId, generation: input.generation,
          expiresAt: claim.claim_expires_at }, fetchImpl: input.fetchImpl, signal: input.signal });
      providerCalls = answer.ok || !["invalid_request", "mcp_unavailable"].includes(answer.code) ? 1 : 0;
      if (answer.ok) providerSessionToDelete = answer.sessionId;
      outcome = !await sameAccount()
        ? { kind: "failed", code: "account_changed" }
        : answer.ok && answer.text.trim() && answer.text.length <= 8_000
          ? { kind: "completed", text: answer.text, providerSessionId: answer.sessionId }
          : { kind: "failed", code: answer.ok ? "provider_error" :
            answer.code === "invalid_request" || answer.code === "mcp_unavailable"
              ? "cancelled_before_send" : answer.code === "network_error" || answer.code === "incomplete"
                ? "network_uncertain" : "provider_error" };
    } catch { outcome = { kind: "failed", code: "context_changed" }; }
  }
  let recorded: z.infer<typeof outcomeSchema> | null = null;
  try { recorded = outcomeSchema.parse(await post({ operation: "outcome",
    request_id: input.requestId, lease_id: lease.lease_id, outcome }, false)); }
  catch { /* The outcome may have committed; never repeat a provider submission. */ }
  if (providerSessionToDelete)
    await deleteManagedConversation({ key, sessionId: providerSessionToDelete,
      fetchImpl: input.fetchImpl });
  if (!recorded) return result("outcome_unconfirmed", providerCalls);
  if (recorded.request_id !== input.requestId || recorded.room_id !== input.roomId)
    return result("outcome_unconfirmed", providerCalls);
  if (recorded.state === "completed" && outcome.kind === "completed" &&
      (recorded.reply as Record<string, unknown> | null)?.text === outcome.text)
    return result("completed", providerCalls);
  return result(recorded.failure_code === "context_changed" ? "context_changed" :
    outcome.kind === "failed" && outcome.code === "account_changed" ? "account_changed" :
      "provider_failed", providerCalls);
}
