/** Native-only, per-session model-token budget. Rates are a verified input,
 * never inferred from an MCP request or from provider output text. */
export type ResponsesActionRateCard = Readonly<{
  revision: string;
  model: string;
  serviceTier: "default";
  inputMicrosPerMillion: number;
  outputMicrosPerMillion: number;
  maxInputTokens: number;
  maxOutputTokens: number;
  verifiedUntilMs: number;
}>;

export type ResponsesActionUsage = Readonly<{
  model: string;
  serviceTier: "default";
  inputTokens: number;
  outputTokens: number;
}>;

export type ResponsesUsageMismatch = "model" | "tier" | "input" |
  "output" | "cost" | "state";

const boundedInteger = (value: number, minimum: number, maximum: number) =>
  Number.isSafeInteger(value) && value >= minimum && value <= maximum;

const micros = (inputTokens: number, outputTokens: number,
  rate: ResponsesActionRateCard) => Math.ceil(
    (inputTokens * rate.inputMicrosPerMillion +
      outputTokens * rate.outputMicrosPerMillion) / 1_000_000);

export class ResponsesActionCostBudget {
  private settledMicros = 0;
  private heldMicros = 0;
  private blocked = false;
  private readonly holds = new Map<string, Readonly<{
    inputTokens: number; maxOutputTokens: number; reservedMicros: number;
  }>>();

  constructor(readonly maximumMicros: number, readonly rate: ResponsesActionRateCard,
    restored?: Readonly<{ settledMicros: number; heldMicros: number; blocked: boolean }>) {
    if (!boundedInteger(maximumMicros, 1, 10_000_000) ||
        !rate.revision || !/^gpt-[A-Za-z0-9._-]{1,64}$/u.test(rate.model) ||
        rate.serviceTier !== "default" ||
        !boundedInteger(rate.inputMicrosPerMillion, 1, 100_000_000) ||
        !boundedInteger(rate.outputMicrosPerMillion, 1, 100_000_000) ||
        !boundedInteger(rate.maxInputTokens, 1, 1_000_000) ||
        !boundedInteger(rate.maxOutputTokens, 1, 100_000) ||
        !Number.isSafeInteger(rate.verifiedUntilMs))
      throw new Error("responses_action_rate_card_invalid");
    if (restored) {
      // An in-flight reservation cannot be reconstructed after process loss.
      if (!boundedInteger(restored.settledMicros, 0, maximumMicros) ||
          restored.heldMicros !== 0 || restored.blocked !== false)
        throw new Error("responses_action_budget_restore_uncertain");
      this.settledMicros = restored.settledMicros;
    }
  }

  state() {
    return { maximumMicros: this.maximumMicros,
      settledMicros: this.settledMicros, heldMicros: this.heldMicros,
      remainingMicros: this.maximumMicros - this.settledMicros - this.heldMicros,
      blocked: this.blocked, rateRevision: this.rate.revision };
  }

  reserve(requestId: string, inputTokens: number, maxOutputTokens: number,
    nowMs = Date.now()): number {
    if (this.blocked || !requestId || this.holds.has(requestId) ||
        !boundedInteger(inputTokens, 1, this.rate.maxInputTokens) ||
        !boundedInteger(maxOutputTokens, 1, this.rate.maxOutputTokens) ||
        !Number.isSafeInteger(nowMs) || nowMs >= this.rate.verifiedUntilMs)
      throw new Error("responses_action_budget_not_current");
    const reservedMicros = micros(inputTokens, maxOutputTokens, this.rate);
    if (reservedMicros < 1 || reservedMicros > this.state().remainingMicros)
      throw new Error("responses_action_budget_exhausted");
    // No await between the remaining check and hold. Concurrent broker calls
    // cannot reserve the same funds in this one native process.
    this.holds.set(requestId, { inputTokens, maxOutputTokens, reservedMicros });
    this.heldMicros += reservedMicros;
    return reservedMicros;
  }

  /** Only a caller certain that no provider request was sent may release. */
  releaseBeforeDispatch(requestId: string): void {
    const hold = this.holds.get(requestId);
    if (!hold || this.blocked) throw new Error("responses_action_budget_hold_missing");
    this.holds.delete(requestId);
    this.heldMicros -= hold.reservedMicros;
  }

  /** Fixed diagnostic only. Never returns provider data, token counts or rates. */
  usageMismatch(requestId: string, usage: ResponsesActionUsage):
    ResponsesUsageMismatch | null {
    const hold = this.holds.get(requestId);
    if (!hold) return "state";
    // OpenAI documents this exact snapshot under the gpt-4o-mini alias with
    // the same text-token rates. Keep every other model identity fail-closed.
    // https://developers.openai.com/api/docs/models/gpt-4o-mini
    if (usage.model !== this.rate.model && !(this.rate.model === "gpt-4o-mini" &&
        usage.model === "gpt-4o-mini-2024-07-18")) return "model";
    if (usage.serviceTier !== this.rate.serviceTier) return "tier";
    if (!boundedInteger(usage.inputTokens, 1, hold.inputTokens)) return "input";
    if (!boundedInteger(usage.outputTokens, 0, hold.maxOutputTokens)) return "output";
    if (micros(usage.inputTokens, usage.outputTokens, this.rate) >
        hold.reservedMicros) return "cost";
    return null;
  }

  settle(requestId: string, usage: ResponsesActionUsage): number {
    const hold = this.holds.get(requestId);
    if (!hold || this.blocked) throw new Error("responses_action_budget_hold_missing");
    if (this.usageMismatch(requestId, usage) !== null) {
      this.blocked = true;
      throw new Error("responses_action_budget_usage_uncertain");
    }
    const observedMicros = micros(usage.inputTokens, usage.outputTokens, this.rate);
    if (observedMicros > hold.reservedMicros) {
      this.blocked = true;
      throw new Error("responses_action_budget_usage_uncertain");
    }
    this.holds.delete(requestId);
    this.heldMicros -= hold.reservedMicros;
    this.settledMicros += observedMicros;
    return observedMicros;
  }

  markUnknown(requestId: string): void {
    if (!this.holds.has(requestId)) throw new Error("responses_action_budget_hold_missing");
    // Keep every hold: a timed-out provider response may still be billed.
    this.blocked = true;
  }
}
