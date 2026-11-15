import { z } from "zod";
import { RESPONSES_ACTION_PILOT_MODEL } from
  "../../../shared/helix-responses-action-provider-request";
import type { ResponsesActionRateCard } from "./responses-action-cost-budget";
import { approvedSetupContractRow } from "./setup-contract-approved-row";

// Recheck these rates against the provider before a later private package.
// Source: https://developers.openai.com/api/docs/models/gpt-4o-mini
// Verified 2026-11-11; this short-lived card fails closed after 2026-11-18.
export const RESPONSES_ACTION_PRIVATE_RATE_CARD: ResponsesActionRateCard = {
  revision: "openai:gpt-4o-mini:default:text:program-8192:2026-11-11",
  model: RESPONSES_ACTION_PILOT_MODEL,
  serviceTier: "default",
  inputMicrosPerMillion: 150_000,
  outputMicrosPerMillion: 600_000,
  maxInputTokens: 128_000,
  maxOutputTokens: 8_192,
  verifiedUntilMs: Date.UTC(2026, 10, 18),
};

// The broker rechecks the rate card after this scope is read. Keep the
// granted lifetime inside that boundary even if those reads take time.
const RATE_CARD_ACTIVATION_MARGIN_MS = 30_000;

const scope = z.object({
  branch: z.literal("responses_session"),
  provider: z.literal("openai"), payer: z.literal("own_key"),
  max_provider_cost_micros: z.number().int().positive().max(10_000_000),
  duration_seconds: z.number().int().min(60).max(86_400),
}).strict();
const personalTaskPresence = z.object({
  stepId: z.literal("task_presence"), state: z.literal("satisfied"),
  observedAtMs: z.number().int(), validUntilMs: z.number().int(),
}).passthrough();
/** This parses a fresh owner-authenticated service read, never renderer scope. */
export function approvedContractResponsesSession(input: Readonly<{
  body: unknown; requestId: string; profileRef: string; deviceRef: string;
  executableSha256: string; packageSha256: string; nowMs: number;
  verifiedPrivateUpdate?: boolean;
  verifiedSignedUpdate?: boolean;
  expectedConnectionKind?: "developer_tunnel" | "personal_stdio";
}>): Readonly<{ requestId: string; maximumMicros: number;
  lifetimeMs: number; rate: ResponsesActionRateCard;
  continueSelectedScopes: boolean }> | null {
  if (input.nowMs >= RESPONSES_ACTION_PRIVATE_RATE_CARD.verifiedUntilMs) return null;
  const value = approvedSetupContractRow({ ...input,
    verifiedPrivateUpdate: input.verifiedPrivateUpdate === true,
    verifiedSignedUpdate: input.verifiedSignedUpdate === true });
  if (!value) return null;
  if (input.expectedConnectionKind === "personal_stdio") {
    const facts = Array.isArray(value.facts) ? value.facts : [];
    if (!facts.some(candidate => {
      const parsed = personalTaskPresence.safeParse(candidate);
      return parsed.success && parsed.data.observedAtMs <= input.nowMs &&
        parsed.data.observedAtMs >= input.nowMs - 5_000 &&
        parsed.data.validUntilMs > input.nowMs;
    })) return null;
  }
  const candidates = value.scopes.filter(candidate =>
    candidate.branch === "responses_session");
  if (candidates.length !== 1) return null;
  const selected = scope.safeParse(candidates[0]);
  if (!selected.success) return null;
  const lifetimeMs = Math.min(selected.data.duration_seconds * 1_000,
    value.approval.expiresAtMs - input.nowMs,
    RESPONSES_ACTION_PRIVATE_RATE_CARD.verifiedUntilMs - input.nowMs -
      RATE_CARD_ACTIVATION_MARGIN_MS);
  if (lifetimeMs < 60_000) return null;
  return { requestId: value.request_id,
    maximumMicros: selected.data.max_provider_cost_micros,
    lifetimeMs, rate: RESPONSES_ACTION_PRIVATE_RATE_CARD,
    continueSelectedScopes: (value.verified_update_continuation === true ||
      value.signed_update_continuation === true) &&
      value.approval.autoResumeSelectedScopes === true };
}
