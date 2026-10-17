import type { ActiveDesktopAccount } from "./active-account-session";
import { checkRoomInterpreterMcpLease, deleteManagedConversation,
  roomInterpreterMcpUrlForAuthority, startAdmittedRoomInterpreterConversation } from "./managed-agent-conversation";
import { claimNativeRoomInterpreterTurn } from "./room-interpreter-claim";
import { issueNativeRoomInterpreterMcpLease } from "./room-interpreter-lease";
import { checkNativeRoomInterpreterClaim } from "./room-interpreter-preflight";
import { recordNativeRoomInterpreterOutcome, type NativeRoomInterpreterOutcome } from "./room-interpreter-outcome";

export type RoomInterpreterCanaryResult = {
  ok: boolean;
  code: "completed" | "missing_key" | "account_changed" | "lease_unconfirmed" |
    "authority_invalid" | "mcp_unavailable" | "claim_unconfirmed" | "context_changed" |
    "provider_failed" | "outcome_unconfirmed";
  requestId: string;
  providerCalls: 0 | 1;
};

/** One bounded native turn. This is not the multi-turn AR-2 participant lifecycle. */
export async function runNativeRoomInterpreterCanary(input: {
  origin: string; desktopSecret: string; account: ActiveDesktopAccount;
  roomId: string; interpreterSessionId: string; generation: number; requestId: string;
  roomAuthority: string; keyForProfile: () => string | null;
  readAccount: () => Promise<ActiveDesktopAccount>;
  fetchImpl?: typeof fetch; signal?: AbortSignal;
}): Promise<RoomInterpreterCanaryResult> {
  const result = (ok: boolean, code: RoomInterpreterCanaryResult["code"], providerCalls: 0 | 1): RoomInterpreterCanaryResult =>
    ({ ok, code, requestId: input.requestId, providerCalls });
  const mcpUrl = roomInterpreterMcpUrlForAuthority(input.roomAuthority);
  if (!mcpUrl) return result(false, "authority_invalid", 0);
  const key = input.keyForProfile();
  if (!key) return result(false, "missing_key", 0);
  const current = await input.readAccount().catch(() => null);
  if (current?.sessionId !== input.account.sessionId || current?.profileId !== input.account.profileId ||
      current?.accountType !== "developer" || input.signal?.aborted)
    return result(false, "account_changed", 0);
  const lease = await issueNativeRoomInterpreterMcpLease({ origin: input.origin,
    desktopSecret: input.desktopSecret, account: input.account, roomId: input.roomId,
    interpreterSessionId: input.interpreterSessionId, generation: input.generation,
    readAccount: input.readAccount, fetchImpl: input.fetchImpl, signal: input.signal });
  if (!lease.ok) return result(false, lease.code === "account_changed" ? "account_changed" : "lease_unconfirmed", 0);
  const scope = { roomId: lease.lease.roomId, interpreterSessionId: lease.lease.interpreterSessionId,
    generation: lease.lease.generation, expiresAt: lease.lease.expiresAt };
  if (!await checkRoomInterpreterMcpLease({ mcpUrl,
    leaseToken: lease.lease.bearerToken, leaseScope: scope,
    fetchImpl: input.fetchImpl, signal: input.signal })) return result(false, "mcp_unavailable", 0);
  if (input.signal?.aborted || !input.keyForProfile()) return result(false, "account_changed", 0);
  const claimed = await claimNativeRoomInterpreterTurn({ origin: input.origin,
    desktopSecret: input.desktopSecret, account: input.account, roomId: input.roomId,
    requestId: input.requestId, leaseId: lease.lease.leaseId,
    hasCurrentProfileKey: () => Boolean(input.keyForProfile()),
    readAccount: input.readAccount, fetchImpl: input.fetchImpl, signal: input.signal });
  if (!claimed.ok) return result(false, claimed.code === "account_changed" ? "account_changed" : "claim_unconfirmed", 0);
  const claimScope = { requestId: claimed.requestId, roomId: claimed.turn.room_id,
    interpreterSessionId: claimed.turn.interpreter_session_id, generation: claimed.turn.generation,
    expiresAt: claimed.claimExpiresAt };
  const currentKey = input.keyForProfile();
  const beforeProvider = await input.readAccount().catch(() => null);
  let outcome: NativeRoomInterpreterOutcome;
  let providerCalls: 0 | 1 = 0;
  let providerSessionToDelete: string | null = null;
  if (!currentKey || currentKey !== key || input.signal?.aborted ||
      beforeProvider?.sessionId !== input.account.sessionId ||
      beforeProvider?.profileId !== input.account.profileId ||
      beforeProvider?.accountType !== "developer") {
    outcome = { kind: "failed", code: "account_changed" };
  } else if (!await checkNativeRoomInterpreterClaim({ origin: input.origin,
    desktopSecret: input.desktopSecret, account: input.account, roomId: input.roomId,
    requestId: input.requestId, leaseId: lease.lease.leaseId,
    claimExpiresAt: claimed.claimExpiresAt, readAccount: input.readAccount,
    fetchImpl: input.fetchImpl, signal: input.signal })) {
    outcome = { kind: "failed", code: "context_changed" };
  } else {
    // The adapter rechecks the lease and claim just before its sole provider submission.
    const answer = await startAdmittedRoomInterpreterConversation({ key: currentKey,
      ownerProfileId: input.account.profileId,
      turn: claimed.turn, mcpUrl, leaseToken: lease.lease.bearerToken,
      leaseScope: scope, claimScope, fetchImpl: input.fetchImpl, signal: input.signal });
    providerCalls = answer.ok || !["invalid_request", "mcp_unavailable"].includes(answer.code) ? 1 : 0;
    outcome = answer.ok && answer.text.trim() && answer.text.length <= 8_000
      ? { kind: "completed", text: answer.text, providerSessionId: answer.sessionId }
      : { kind: "failed", code: answer.ok ? "provider_error" :
          answer.code === "mcp_unavailable" || answer.code === "invalid_request"
            ? "cancelled_before_send" : answer.code === "network_error" || answer.code === "incomplete"
              ? "network_uncertain" : "provider_error" };
    if (answer.ok) providerSessionToDelete = answer.sessionId;
  }
  const recorded = await recordNativeRoomInterpreterOutcome({ origin: input.origin,
    desktopSecret: input.desktopSecret, account: input.account, roomId: input.roomId,
    requestId: input.requestId, leaseId: lease.lease.leaseId, outcome,
    readAccount: input.readAccount, fetchImpl: input.fetchImpl });
  if (providerSessionToDelete && currentKey)
    await deleteManagedConversation({ key: currentKey, sessionId: providerSessionToDelete,
      fetchImpl: input.fetchImpl });
  if (!recorded.ok) return result(false, recorded.code === "account_changed" ? "account_changed" : "outcome_unconfirmed", providerCalls);
  if (recorded.state === "completed") return result(true, "completed", providerCalls);
  return result(false, outcome.kind === "failed" && outcome.code === "context_changed"
    ? "context_changed" : outcome.kind === "failed" && outcome.code === "account_changed"
      ? "account_changed" : "provider_failed", providerCalls);
}
