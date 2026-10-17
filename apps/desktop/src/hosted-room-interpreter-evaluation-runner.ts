/** Native-only AR-2 dispatch. The first hosted lease and Agents session are
 * retained in this process for one separately admitted correction only. */
import crypto from "node:crypto";
import { z } from "zod";
import { DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER } from "../../../shared/desktop-mcp-tunnel";
import { ROOM_INTERPRETER_ROOM_ID_PATTERN } from "../../../shared/room-interpreter-mcp";
import { hostedRoomInterpreterEvaluationClaimSchema,
  hostedRoomInterpreterEvaluationPreflightSchema,
  hostedRoomInterpreterEvaluationOwnerStatusSchema } from
  "../../../shared/hosted-room-interpreter-evaluation";
import type { LiveConnectionResult, RoomMcpStatusCallReceipt } from
  "../../../shared/desktop-live-connection";
import type { ActiveDesktopAccount } from "./active-account-session";
import { hostedRoomInterpreterLeaseSchema } from "./hosted-room-interpreter-canary";
import { checkRoomInterpreterMcpLease, confirmSavedRoomMcpStatusCall,
  continueAdmittedRoomInterpreterEvaluationConversation,
  deleteManagedConversation, roomInterpreterMcpUrlForAuthority,
  startAdmittedRoomInterpreterEvaluationConversation,
  type RoomInterpreterSessionBinding } from "./managed-agent-conversation";

type Lease = z.infer<typeof hostedRoomInterpreterLeaseSchema>;
type Claim = z.infer<typeof hostedRoomInterpreterEvaluationClaimSchema>;
type Outcome = { kind: "completed"; text: string; providerSessionId: string } |
  { kind: "failed"; code: "provider_error" | "network_uncertain" | "account_changed" |
    "lease_revoked" | "context_changed" | "cancelled_before_send" };
type Retained = { lease: Lease; mcpUrl: string; binding: RoomInterpreterSessionBinding;
  providerSessionId: string; firstResultHash: string; keyHash: string; accountSessionId: string };
export type HostedRoomEvaluationResult = { ok: boolean;
  code: "completed" | "request_rejected" | "account_changed" | "missing_key" |
    "not_ready" | "busy" | "lease_unconfirmed" | "mcp_unavailable" |
    "claim_unconfirmed" | "context_changed" | "provider_failed" | "outcome_unconfirmed";
  providerCalls: 0 | 1; roomMcpStatusCallObserved?: true;
  roomMcpStatusCallReceipt?: RoomMcpStatusCallReceipt;
  roomMcpSavedItemConfirmed?: true };

export function projectHostedRoomEvaluationResult(result: HostedRoomEvaluationResult): LiveConnectionResult {
  return { ok: result.ok, code: result.ok ? "room_hosted_interpreter_evaluation_completed" :
    result.code === "missing_key" ? "missing_key" :
      result.code === "account_changed" ? "account_changed" :
        result.code === "not_ready" ? "room_hosted_interpreter_evaluation_not_ready" :
          result.code === "busy" ? "room_hosted_interpreter_busy" :
            "room_hosted_interpreter_evaluation_unconfirmed",
  providerRequestMayHaveBeenSent: result.providerCalls === 1,
  ...(result.roomMcpStatusCallObserved ? { roomMcpStatusCallObserved: true,
    ...(result.roomMcpStatusCallReceipt
      ? { roomMcpStatusCallReceipt: result.roomMcpStatusCallReceipt } : {}),
    ...(result.roomMcpSavedItemConfirmed
      ? { roomMcpSavedItemConfirmed: true } : {}) } : {}) };
}

export class HostedRoomInterpreterEvaluationRunner {
  private readonly retained = new Map<string, Retained>();
  private readonly usedRequests = new Set<string>();
  private readonly busy = new Set<string>();
  private closing = false;

  constructor(private readonly dependencies: {
    checkLease?: typeof checkRoomInterpreterMcpLease;
    start?: typeof startAdmittedRoomInterpreterEvaluationConversation;
    continue?: typeof continueAdmittedRoomInterpreterEvaluationConversation;
    confirmSavedItem?: typeof confirmSavedRoomMcpStatusCall;
    deleteSession?: typeof deleteManagedConversation;
  } = {}) {}

  /** Key replacement/disconnect clears only this native profile's retained correction context. */
  async closeRetainedForProfile(profileId: string, key: string | null): Promise<boolean> {
    const matching = [...this.retained.entries()].filter(([, entry]) =>
      entry.binding.ownerProfileId === profileId);
    for (const [scope] of matching) this.retained.delete(scope);
    const outcomes = await Promise.all(matching.map(async ([, entry]) => {
      if (!key || crypto.createHash("sha256").update(key).digest("hex") !== entry.keyHash)
        return false;
      try { return await (this.dependencies.deleteSession ?? deleteManagedConversation)({
        key, sessionId: entry.providerSessionId }); }
      catch { return false; }
    }));
    return outcomes.every(Boolean);
  }

  /** Normal-quit cleanup of first-turn sessions that were retained for a correction. */
  async closeRetainedConversations(keyForProfile: (profileId: string) => string | null): Promise<boolean> {
    this.closing = true;
    const hadActiveTurn = this.busy.size > 0;
    const retained = [...this.retained.values()];
    this.retained.clear();
    const outcomes = await Promise.all(retained.map(async entry => {
      try {
        const key = keyForProfile(entry.binding.ownerProfileId);
        if (!key || crypto.createHash("sha256").update(key).digest("hex") !== entry.keyHash)
          return false;
        return await (this.dependencies.deleteSession ?? deleteManagedConversation)({
          key, sessionId: entry.providerSessionId });
      }
      catch { return false; }
    }));
    // An in-flight turn will see `closing` and delete its own session in `finally`.
    // Its outcome cannot be confirmed by this cleanup call.
    return outcomes.every(Boolean) && !hadActiveTurn && this.busy.size === 0;
  }

  async run(input: {
    origin: string; desktopSecret: string; account: ActiveDesktopAccount;
    roomId: string; interpreterSessionId: string; generation: number;
    requestId: string; turnOrdinal: 1 | 2;
    keyForProfile: () => string | null;
    readAccount: () => Promise<ActiveDesktopAccount>;
    fetchImpl?: typeof fetch; signal?: AbortSignal;
  }): Promise<HostedRoomEvaluationResult> {
    const result = (code: HostedRoomEvaluationResult["code"], providerCalls: 0 | 1 = 0,
      roomMcpStatusCallReceipt?: RoomMcpStatusCallReceipt,
      roomMcpSavedItemConfirmed = false): HostedRoomEvaluationResult => ({
      ok: code === "completed", code, providerCalls,
      ...(roomMcpStatusCallReceipt ? { roomMcpStatusCallObserved: true,
        roomMcpStatusCallReceipt,
        ...(roomMcpSavedItemConfirmed ? { roomMcpSavedItemConfirmed: true } : {}) } : {}),
    });
    let origin: URL;
    try { origin = new URL(input.origin); } catch { return result("request_rejected"); }
    if (origin.protocol !== "http:" || origin.hostname !== "127.0.0.1" || !origin.port ||
        origin.pathname !== "/" || origin.search || origin.hash || !input.desktopSecret ||
        input.account.accountType !== "developer" ||
        !ROOM_INTERPRETER_ROOM_ID_PATTERN.test(input.roomId) ||
        !/^room_interpreter:[0-9a-f-]{36}$/iu.test(input.interpreterSessionId) ||
        !Number.isSafeInteger(input.generation) || input.generation < 1 ||
        !/^room_interpreter_turn:[0-9a-f-]{36}$/iu.test(input.requestId) ||
        (input.turnOrdinal !== 1 && input.turnOrdinal !== 2)) return result("request_rejected");
    const key = input.keyForProfile();
    if (!key) return result("missing_key");
    const scope = `${input.account.sessionId}:${input.roomId}:${input.interpreterSessionId}:${input.generation}`;
    if (this.closing) return result("not_ready");
    if (this.busy.has(scope)) return result("busy");
    if (this.usedRequests.has(input.requestId)) return result("not_ready");
    const prior = input.turnOrdinal === 2 ? this.retained.get(scope) : null;
    if (input.turnOrdinal === 2 && (!prior || prior.accountSessionId !== input.account.sessionId ||
        prior.keyHash !== crypto.createHash("sha256").update(key).digest("hex") ||
        Date.parse(prior.lease.expires_at) <= Date.now() + 30_000)) return result("not_ready");
    if (input.turnOrdinal === 1 && this.retained.has(scope)) return result("not_ready");
    this.busy.add(scope);
    this.usedRequests.add(input.requestId);
    if (input.turnOrdinal === 2) this.retained.delete(scope);
    const sameAccount = async () => {
      const current = await input.readAccount().catch(() => null);
      return !input.signal?.aborted && current?.sessionId === input.account.sessionId &&
        current?.profileId === input.account.profileId && current?.accountType === "developer" &&
        input.keyForProfile() === key;
    };
    const post = async (body: object, honorAbort = true): Promise<unknown> => {
      const signal = honorAbort && input.signal
        ? AbortSignal.any([input.signal, AbortSignal.timeout(10_000)])
        : AbortSignal.timeout(10_000);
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
    let retainedSession: string | null = prior?.providerSessionId ?? null;
    let providerCalls: 0 | 1 = 0;
    let roomMcpStatusCallReceipt: RoomMcpStatusCallReceipt | undefined;
    try {
      if (!await sameAccount()) return result("account_changed");
      let lease: Lease;
      if (prior) lease = prior.lease;
      else {
        try { lease = hostedRoomInterpreterLeaseSchema.parse(await post({ operation: "lease",
          interpreter_session_id: input.interpreterSessionId, generation: input.generation })); }
        catch { return result("lease_unconfirmed"); }
      }
      if (lease.room_id !== input.roomId ||
          lease.interpreter_session_id !== input.interpreterSessionId ||
          lease.generation !== input.generation || !await sameAccount())
        return result("account_changed");
      const mcpUrl = prior?.mcpUrl ?? roomInterpreterMcpUrlForAuthority(lease.room_authority);
      if (!mcpUrl || Date.parse(lease.expires_at) <= Date.now() + 30_000)
        return result("lease_unconfirmed");
      const leaseScope = { roomId: input.roomId, interpreterSessionId: input.interpreterSessionId,
        generation: input.generation, expiresAt: lease.expires_at };
      if (!await (this.dependencies.checkLease ?? checkRoomInterpreterMcpLease)({ mcpUrl, leaseToken: lease.bearer_token,
        leaseScope, fetchImpl: input.fetchImpl, signal: input.signal })) return result("mcp_unavailable");
      if (!await sameAccount()) return result("account_changed");
      let claim: Claim;
      try {
        claim = hostedRoomInterpreterEvaluationClaimSchema.parse(await post({
          operation: "evaluation_claim", request_id: input.requestId,
          turn_ordinal: input.turnOrdinal, lease: { room_id: lease.room_id,
            interpreter_session_id: lease.interpreter_session_id,
            generation: lease.generation, lease_id: lease.lease_id,
            expires_at: lease.expires_at },
        }));
      } catch { return result("claim_unconfirmed"); }
      if (claim.request_id !== input.requestId || claim.turn_ordinal !== input.turnOrdinal ||
          claim.lease_id !== lease.lease_id || claim.turn.room_id !== input.roomId ||
          (input.turnOrdinal === 2 && (!prior || claim.turn.turn_ordinal !== 2 ||
            claim.turn.prior_reply.request_id !== prior.binding.firstRequestId ||
            claim.turn.prior_reply.provider_session_id !== prior.providerSessionId ||
            claim.turn.prior_reply.result_sha256 !== prior.firstResultHash)))
        return result("claim_unconfirmed");
      let outcome: Outcome;
      let providerAttempted = false;
      if (!await sameAccount()) outcome = { kind: "failed",
        code: input.signal?.aborted ? "cancelled_before_send" : "account_changed" };
      else {
        try {
          const preflight = hostedRoomInterpreterEvaluationPreflightSchema.parse(await post({
            operation: "evaluation_preflight", request_id: input.requestId,
            turn_ordinal: input.turnOrdinal, lease_id: lease.lease_id,
            claim_expires_at: claim.claim_expires_at,
          }));
          if (preflight.request_id !== input.requestId ||
              preflight.turn_ordinal !== input.turnOrdinal ||
              preflight.lease_id !== lease.lease_id ||
              !await sameAccount()) throw Error("context_changed");
          const claimScope = { requestId: input.requestId, roomId: input.roomId,
            interpreterSessionId: input.interpreterSessionId,
            generation: input.generation, expiresAt: claim.claim_expires_at };
          providerAttempted = true;
          const answer = input.turnOrdinal === 1
            ? await (this.dependencies.start ?? startAdmittedRoomInterpreterEvaluationConversation)({ key,
              ownerProfileId: input.account.profileId, turn: claim.turn,
              mcpUrl, leaseToken: lease.bearer_token, leaseScope, claimScope,
              fetchImpl: input.fetchImpl, signal: input.signal })
            : await (this.dependencies.continue ?? continueAdmittedRoomInterpreterEvaluationConversation)({ key,
              turn: claim.turn, mcpUrl, leaseToken: lease.bearer_token,
              leaseScope, claimScope, roomBinding: prior!.binding,
              fetchImpl: input.fetchImpl, signal: input.signal });
          providerCalls = answer.ok || !["invalid_request", "mcp_unavailable"].includes(answer.code) ? 1 : 0;
          roomMcpStatusCallReceipt = answer.ok ? answer.roomMcpStatusCallReceipt : undefined;
          if (answer.ok) retainedSession = answer.sessionId;
          outcome = !await sameAccount()
            ? { kind: "failed", code: input.signal?.aborted
              ? providerCalls === 1 ? "network_uncertain" : "cancelled_before_send"
              : "account_changed" }
            : answer.ok && answer.text.trim() && answer.text.length <= 8_000 &&
                (input.turnOrdinal === 1 || answer.sessionId === prior?.providerSessionId)
              ? { kind: "completed", text: answer.text, providerSessionId: answer.sessionId }
              : { kind: "failed", code: answer.ok ? "provider_error" :
                answer.code === "invalid_request" || answer.code === "mcp_unavailable"
                  ? "cancelled_before_send" : answer.code === "network_error" || answer.code === "incomplete"
                    ? "network_uncertain" : "provider_error" };
        } catch {
          if (providerAttempted) providerCalls = 1;
          outcome = { kind: "failed", code: providerAttempted ? "network_uncertain" :
            input.signal?.aborted ? "cancelled_before_send" : "context_changed" };
        }
      }
      let recorded: z.infer<typeof hostedRoomInterpreterEvaluationOwnerStatusSchema> | null = null;
      try { recorded = hostedRoomInterpreterEvaluationOwnerStatusSchema.parse(await post({
        operation: "evaluation_outcome", request_id: input.requestId,
        turn_ordinal: input.turnOrdinal, lease_id: lease.lease_id, outcome,
      }, false)); }
      catch { /* The outcome may have committed. Never repeat an uncertain provider input. */ }
      if (!recorded || recorded.request_id !== input.requestId ||
          recorded.room_id !== input.roomId ||
          recorded.turn_ordinal !== input.turnOrdinal)
        return result("outcome_unconfirmed", providerCalls);
      if (outcome.kind === "completed" && recorded.state === "completed" &&
          recorded.reply?.text === outcome.text &&
          recorded.reply.provider_session_id === outcome.providerSessionId) {
        if (input.turnOrdinal === 1 && !this.closing) {
          this.retained.set(scope, { lease, mcpUrl,
            binding: { ownerProfileId: input.account.profileId,
              roomAuthority: new URL(mcpUrl).origin, roomId: input.roomId,
              interpreterSessionId: input.interpreterSessionId,
              generation: input.generation, firstRequestId: input.requestId },
            providerSessionId: outcome.providerSessionId,
            firstResultHash: recorded.reply.result_sha256,
            keyHash: crypto.createHash("sha256").update(key).digest("hex"),
            accountSessionId: input.account.sessionId });
          retainedSession = null;
        }
        const savedItemConfirmed = roomMcpStatusCallReceipt && await sameAccount()
          ? await (this.dependencies.confirmSavedItem ?? confirmSavedRoomMcpStatusCall)({
            key, sessionId: outcome.providerSessionId,
            receipt: roomMcpStatusCallReceipt, fetchImpl: input.fetchImpl,
            signal: input.signal }).catch(() => false) : false;
        return result("completed", providerCalls, roomMcpStatusCallReceipt,
          savedItemConfirmed);
      }
      return result(recorded.failure_code === "context_changed" ? "context_changed" :
        outcome.kind === "failed" && outcome.code === "account_changed" ? "account_changed" :
          "provider_failed", providerCalls);
    } finally {
      this.busy.delete(scope);
      if (retainedSession) await (this.dependencies.deleteSession ?? deleteManagedConversation)({ key,
        sessionId: retainedSession, fetchImpl: input.fetchImpl });
    }
  }
}
