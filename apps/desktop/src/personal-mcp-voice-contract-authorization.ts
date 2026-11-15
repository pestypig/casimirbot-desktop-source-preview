import { helixSetupDiscordVoiceScopeSchema } from "@shared/helix-setup-contract-intent";
import type { PersonalMcpVoiceProof } from "@shared/personal-mcp-voice-contract";
import { approvedSetupContractRow } from "./setup-contract-approved-row";
import { currentIsolatedTranscriptionRate } from
  "../../../shared/discord-isolated-transcription-rate-card";

type ReviewedVoiceOperation = Extract<PersonalMcpVoiceProof["operation"],
  { kind: "invite" | "companion_offer" }>;

/** Recheck the owner's current review, including a verified signed-update
 * continuation, before the native installation signs an invitation. */
export function isApprovedPersonalMcpVoiceInvite(input: Readonly<{
  body: unknown; operation: ReviewedVoiceOperation; accountSessionId: string;
  profileRef: string; deviceRef: string; taskRef: string;
  executableSha256: string; packageSha256: string; nowMs: number;
  verifiedSignedUpdate: boolean;
}>): boolean {
  if (!input.body || typeof input.body !== "object" ||
      (input.body as Record<string, unknown>).owner_session_ref !==
        input.accountSessionId ||
      input.operation.contract.task_ref !== input.taskRef) return false;
  const row = approvedSetupContractRow({
    body: input.body, requestId: input.operation.contract.request_id,
    profileRef: input.profileRef, deviceRef: input.deviceRef,
    executableSha256: input.executableSha256,
    packageSha256: input.packageSha256, nowMs: input.nowMs,
    verifiedPrivateUpdate: false,
    verifiedSignedUpdate: input.verifiedSignedUpdate,
    expectedConnectionKind: "personal_stdio",
  });
  if (!row || (row as { task_ref?: unknown }).task_ref !== input.taskRef ||
      !Array.isArray(row.scopes)) return false;
  const approvedAtMs = (row.approval as { approvedAtMs?: unknown }).approvedAtMs;
  if (typeof approvedAtMs !== "number" || !Number.isSafeInteger(approvedAtMs) ||
      new Date(approvedAtMs).toISOString() !==
        input.operation.contract.approved_at ||
      new Date(row.approval.expiresAtMs).toISOString() !==
        input.operation.contract.expires_at ||
      row.review_revision !== input.operation.contract.reviewed_revision)
    return false;
  const requested = helixSetupDiscordVoiceScopeSchema.safeParse(
    input.operation.contract.scope);
  if (!requested.success) return false;
  return row.scopes.some(scope => {
    const stored = helixSetupDiscordVoiceScopeSchema.safeParse(scope);
    return stored.success &&
      JSON.stringify(stored.data) === JSON.stringify(requested.data);
  });
}

/** A review is necessary but does not issue an STT allowance. The caller must
 * still verify the native own-key credential, exact issued invitation, hosted
 * worker admission and current participant consent before funding any call. */
export function reviewedPersonalMcpIsolatedTranscription(input: Parameters<
  typeof isApprovedPersonalMcpVoiceInvite>[0]): Readonly<{
    requestId: string; model: "gpt-transcribe"; payer: "own_key";
    roomId: string; maxCalls: number; maximumFundedCalls: number;
    maximumMicros: number;
    reserveMicrosPerCall: number; rateRevision: string;
    expiresAtMs: number;
  }> | null {
  const rate = currentIsolatedTranscriptionRate(input.nowMs);
  if (!rate || !isApprovedPersonalMcpVoiceInvite(input)) return null;
  const voice = helixSetupDiscordVoiceScopeSchema.safeParse(
    input.operation.contract.scope);
  if (!voice.success || voice.data.mode !== "gpt_live" ||
      voice.data.isolated_transcription?.payer !== "own_key" ||
      voice.data.isolated_transcription.model !== rate.model) return null;
  const requested = voice.data.isolated_transcription;
  if (requested.max_provider_cost_micros < rate.reserveMicrosPerCall) return null;
  const lifetimeMs = Math.min(requested.duration_seconds * 1_000,
    Date.parse(input.operation.contract.expires_at) - input.nowMs,
    rate.verifiedUntilMs - input.nowMs);
  if (!Number.isSafeInteger(lifetimeMs) || lifetimeMs < 60_000) return null;
  return { requestId: input.operation.contract.request_id,
    model: rate.model, payer: "own_key", roomId: voice.data.room_ref,
    maxCalls: requested.max_calls,
    maximumFundedCalls: Math.min(requested.max_calls,
      Math.floor(requested.max_provider_cost_micros / rate.reserveMicrosPerCall)),
    maximumMicros: requested.max_provider_cost_micros,
    reserveMicrosPerCall: rate.reserveMicrosPerCall,
    rateRevision: rate.revision, expiresAtMs: input.nowMs + lifetimeMs };
}
