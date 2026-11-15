import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { performance } from "node:perf_hooks";
import type { DesktopProviderCredentialKeyring } from
  "./provider-credential-key";
import { buildHelixRealtimeProviderSession } from
  "../../../shared/helix-realtime-session";
import { buildResponsesActionProviderRequest,
  type ResponsesActionProviderMenu } from
  "../../../shared/helix-responses-action-provider-request";
import { buildResponsesMonitorProviderRequest,
  type ResponsesMonitorProviderInput } from
  "../../../shared/helix-responses-monitor-provider-request";
import { buildMinecraftShelterProviderRequest,
  type ShelterProviderInput } from
  "../../../shared/helix-minecraft-shelter-provider-request";
import { buildCompanionProgramProviderRequest,
  type CompanionProgramMenu } from
  "../../../shared/helix-companion-child-provider-request";
import { buildCompanionResidentProviderRequest,
  type CompanionResidentProviderMenu } from
  "../../../shared/helix-companion-resident-provider-request";
import { ResponsesActionCostBudget, type ResponsesActionRateCard } from
  "./responses-action-cost-budget";
import type { ResponsesContinuationLedger } from
  "./setup-contract-responses-continuation-ledger";

const ALGORITHM = "aes-256-gcm" as const;
const MAX_REQUEST_BYTES = 256 * 1_024;
const BROKER_SCHEMA = "casimir_desktop_provider_credential_broker/1" as const;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/u;
const OPENAI_REALTIME_CLIENT_SECRETS_URL =
  "https://api.openai.com/v1/realtime/client_secrets" as const;
const OPENAI_REALTIME_CALLS_URL =
  "https://api.openai.com/v1/realtime/calls" as const;
const OPENAI_REALTIME_TIMEOUT_MS = 10_000;
const OPENAI_RESPONSES_ACTION_URL = "https://api.openai.com/v1/responses";
const OPENAI_RESPONSES_INPUT_TOKENS_URL =
  "https://api.openai.com/v1/responses/input_tokens";
const MAX_RESPONSES_ACTION_BYTES = 65_536;

export type DesktopProviderCredentialBroker = Readonly<{
  origin: string;
  token: string;
  activeKeyId: string;
  openAiRealtimeAvailable: boolean;
  /** Native owner confirmation must call this; server requests cannot mint it. */
  authorizeResponsesActionChoiceOnce: (input: {
    requesterRef: string; ownerSessionId: string; model: string; lifetimeMs?: number;
  }) => boolean;
  authorizeResponsesActionSession: (input: {
    requesterRef: string; ownerSessionId: string; model: string;
    lifetimeMs: number; maxCalls: number;
    costLimit?: Readonly<{ maximumMicros: number; rate: ResponsesActionRateCard }>;
    contractRequestId?: string;
    continuationLedger?: ResponsesContinuationLedger;
  }) => boolean;
  responsesActionSessionState: (requesterRef: string, ownerSessionId: string) => {
    active: boolean; remainingCalls: number; maxCalls: number; expiresAt: string | null;
    kind: "single_choice" | "development_session" | null; model: string | null;
    costBudget: ReturnType<ResponsesActionCostBudget["state"]> | null;
    contractRequestId: string | null;
  };
  responsesActionProviderKeyAvailable: (requesterRef: string,
    ownerSessionId: string) => Promise<boolean>;
  revokeResponsesActionSession: (requesterRef: string) => boolean;
  close: () => Promise<void>;
}>;

type ProviderCredentialEnvelope = Readonly<{
  encryptedValue: string;
  keyId: string;
  algorithm: typeof ALGORITHM;
}>;

const keyBytes = (key: string): Buffer => {
  const decoded = Buffer.from(key, "base64url");
  if (decoded.length !== 32) {
    throw new Error("desktop_provider_credential_broker_key_invalid");
  }
  return decoded;
};

const keyHash = (key: Buffer): string => crypto
  .createHash("sha256")
  .update(key)
  .digest("base64url")
  .slice(0, 12);

const nativeKeyId = (key: Buffer): string => `native:${keyHash(key)}`;
const legacyEnvironmentKeyId = (key: Buffer): string => `env:${keyHash(key)}`;

const encryptWithKey = (
  value: unknown,
  aad: string,
  key: Buffer,
): ProviderCredentialEnvelope => {
  const dataKey = crypto.randomBytes(32);
  const wrapIv = crypto.randomBytes(12);
  const wrapCipher = crypto.createCipheriv(ALGORITHM, key, wrapIv);
  wrapCipher.setAAD(Buffer.from(`${aad}\nprovider-credential-data-key`, "utf8"));
  const wrappedKey = Buffer.concat([
    wrapCipher.update(dataKey),
    wrapCipher.final(),
  ]);
  const payloadIv = crypto.randomBytes(12);
  const payloadCipher = crypto.createCipheriv(ALGORITHM, dataKey, payloadIv);
  payloadCipher.setAAD(Buffer.from(aad, "utf8"));
  const encryptedPayload = Buffer.concat([
    payloadCipher.update(Buffer.from(JSON.stringify(value), "utf8")),
    payloadCipher.final(),
  ]);
  dataKey.fill(0);
  return {
    encryptedValue: [
      "v2",
      wrapIv.toString("base64url"),
      wrapCipher.getAuthTag().toString("base64url"),
      wrappedKey.toString("base64url"),
      payloadIv.toString("base64url"),
      payloadCipher.getAuthTag().toString("base64url"),
      encryptedPayload.toString("base64url"),
    ].join(":"),
    keyId: nativeKeyId(key),
    algorithm: ALGORITHM,
  };
};

const decryptV1 = (
  parts: string[],
  aad: string,
  key: Buffer,
): unknown => {
  if (parts.length !== 4) {
    throw new Error("provider_credential_envelope_invalid");
  }
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(parts[1], "base64url"),
  );
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(Buffer.from(parts[2], "base64url"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(parts[3], "base64url")),
    decipher.final(),
  ]).toString("utf8");
  return JSON.parse(plaintext) as unknown;
};

const decryptV2 = (
  parts: string[],
  aad: string,
  key: Buffer,
): unknown => {
  if (parts.length !== 7) {
    throw new Error("provider_credential_envelope_invalid");
  }
  const wrapDecipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(parts[1], "base64url"),
  );
  wrapDecipher.setAAD(
    Buffer.from(`${aad}\nprovider-credential-data-key`, "utf8"),
  );
  wrapDecipher.setAuthTag(Buffer.from(parts[2], "base64url"));
  const dataKey = Buffer.concat([
    wrapDecipher.update(Buffer.from(parts[3], "base64url")),
    wrapDecipher.final(),
  ]);
  try {
    const payloadDecipher = crypto.createDecipheriv(
      ALGORITHM,
      dataKey,
      Buffer.from(parts[4], "base64url"),
    );
    payloadDecipher.setAAD(Buffer.from(aad, "utf8"));
    payloadDecipher.setAuthTag(Buffer.from(parts[5], "base64url"));
    const plaintext = Buffer.concat([
      payloadDecipher.update(Buffer.from(parts[6], "base64url")),
      payloadDecipher.final(),
    ]).toString("utf8");
    return JSON.parse(plaintext) as unknown;
  } finally {
    dataKey.fill(0);
  }
};

const decryptWithKeyring = (input: {
  encryptedValue: string;
  aad: string;
  storedKeyId: string;
  keyring: DesktopProviderCredentialKeyring;
}): unknown => {
  const parts = input.encryptedValue.split(":");
  const candidates = [
    input.keyring.activeKey,
    ...input.keyring.retiredKeys,
  ].map(keyBytes);
  try {
    const selected = candidates.find((candidate) => {
      const admittedIds = [
        nativeKeyId(candidate),
        legacyEnvironmentKeyId(candidate),
      ];
      return admittedIds.includes(input.storedKeyId);
    });
    if (!selected) throw new Error("provider_credential_key_id_mismatch");
    if (parts[0] === "v1") return decryptV1(parts, input.aad, selected);
    if (parts[0] === "v2") return decryptV2(parts, input.aad, selected);
    throw new Error("provider_credential_envelope_invalid");
  } finally {
    for (const candidate of candidates) candidate.fill(0);
  }
};

const readJsonBody = async (request: http.IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > MAX_REQUEST_BYTES) {
      throw new Error("provider_credential_broker_payload_too_large");
    }
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
};

const isAuthorized = (
  request: http.IncomingMessage,
  token: string,
): boolean => {
  const supplied = request.headers.authorization?.replace(/^Bearer /u, "") ?? "";
  if (!TOKEN_PATTERN.test(supplied)) return false;
  return crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(token));
};

const sendJson = (
  response: http.ServerResponse,
  status: number,
  body: unknown,
): void => {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
};

/** Preserve only the fields the actor validates. In particular, reasoning
 * items and provider diagnostics never leave the native credential broker. */
const projectResponsesActionChoiceReply = (raw: unknown, maxTextLength = 1_024): unknown => {
  const value = raw && typeof raw === "object" && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const output = Array.isArray(value.output) && value.output.length <= 32
    ? value.output.map((rawItem) => {
      const item = rawItem && typeof rawItem === "object" && !Array.isArray(rawItem)
        ? rawItem as Record<string, unknown> : {};
      if (item.type === "reasoning") return { type: "reasoning" };
      if (item.type !== "message") return { type: "invalid" };
      const content = Array.isArray(item.content) && item.content.length <= 4
        ? item.content.map((rawContent) => {
          const part = rawContent && typeof rawContent === "object" &&
            !Array.isArray(rawContent) ? rawContent as Record<string, unknown> : {};
          if (part.type === "refusal") return { type: "refusal" };
          if (part.type === "output_text" && typeof part.text === "string" &&
              part.text.length <= maxTextLength) return { type: "output_text", text: part.text };
          return { type: "invalid" };
        }) : [{ type: "invalid" }];
      return { type: "message", role: item.role === "assistant" ? "assistant" : "invalid",
        status: item.status === "completed" ? "completed" : "invalid", content };
    }) : [{ type: "invalid" }];
  return { id: typeof value.id === "string" && value.id.length <= 320 ? value.id : null,
    object: value.object === "response" ? "response" : "invalid",
    status: value.status === "completed" ? "completed" : "invalid",
    error: value.error == null ? null : { present: true },
    incomplete_details: value.incomplete_details == null ? null : { present: true },
    output };
};

export const startDesktopProviderCredentialBroker = async (input: {
  keyring: DesktopProviderCredentialKeyring;
  token?: string;
  openAiApiKey?: string;
  resolveOpenAiApiKey?: (requesterRef: string, approvedOwnerSessionId?: string) => Promise<string | null>;
  validateContractResponsesGrant?: (requestId: string,
    approvedOwnerSessionId: string) => Promise<boolean>;
  fetchImpl?: typeof fetch;
}): Promise<DesktopProviderCredentialBroker> => {
  const activeKey = keyBytes(input.keyring.activeKey);
  for (const retired of input.keyring.retiredKeys) keyBytes(retired);
  const token = input.token ?? crypto.randomBytes(32).toString("base64url");
  if (!TOKEN_PATTERN.test(token)) {
    throw new Error("desktop_provider_credential_broker_token_invalid");
  }
  const activeKeyId = nativeKeyId(activeKey);
  const openAiApiKey = input.openAiApiKey?.trim() ?? "";
  const fetchImpl = input.fetchImpl ?? globalThis.fetch;
  const responsesActionGrants = new Map<string, {
    ownerSessionId: string; model: string; expiresAt: number;
    expiresAtIso: string; remainingCalls: number; maxCalls: number;
    kind: "single_choice" | "development_session";
    costBudget?: ResponsesActionCostBudget;
    contractRequestId?: string;
    continuationLedger?: ResponsesContinuationLedger;
    revoked?: boolean;
  }>();
  const server = http.createServer(async (request, response) => {
    if (request.socket.remoteAddress !== "127.0.0.1") {
      sendJson(response, 403, { ok: false, error: "loopback_required" });
      return;
    }
    if (request.method !== "POST" || !isAuthorized(request, token)) {
      sendJson(response, 401, { ok: false, error: "broker_unauthorized" });
      return;
    }
    try {
      const body = await readJsonBody(request) as Record<string, unknown>;
      if (request.url === "/v1/key-id") {
        sendJson(response, 200, {
          schema: BROKER_SCHEMA,
          ok: true,
          keyId: activeKeyId,
        });
        return;
      }
      if (request.url === "/v1/encrypt") {
        const aad = typeof body.aad === "string" ? body.aad.trim() : "";
        if (!aad) throw new Error("provider_credential_aad_required");
        const envelope = encryptWithKey(body.value, aad, activeKey);
        sendJson(response, 200, {
          schema: BROKER_SCHEMA,
          ok: true,
          envelope,
        });
        return;
      }
      if (request.url === "/v1/decrypt") {
        const aad = typeof body.aad === "string" ? body.aad.trim() : "";
        if (!aad) throw new Error("provider_credential_aad_required");
        const encryptedValue = typeof body.encryptedValue === "string"
          ? body.encryptedValue
          : "";
        const storedKeyId = typeof body.storedKeyId === "string"
          ? body.storedKeyId
          : "";
        if (!encryptedValue || !storedKeyId) {
          throw new Error("provider_credential_envelope_invalid");
        }
        const value = decryptWithKeyring({
          encryptedValue,
          aad,
          storedKeyId,
          keyring: input.keyring,
        });
        sendJson(response, 200, {
          schema: BROKER_SCHEMA,
          ok: true,
          value,
        });
        return;
      }
      if (request.url === "/v1/openai/responses/action-choice" ||
          request.url === "/v1/openai/responses/monitor" ||
          request.url === "/v1/openai/responses/minecraft-shelter" ||
          request.url === "/v1/openai/responses/companion-program" ||
          request.url === "/v1/openai/responses/companion-resident-program") {
        const requesterRef = typeof body.requesterRef === "string"
          ? body.requesterRef : "";
        if (!/^requester:responses-action:[a-f0-9]{20}$/u.test(requesterRef))
          throw new Error("responses_action_requester_invalid");
        // The native process owns both credential release and the fixed,
        // no-tools provider request. A local caller cannot supply prompts.
        const providerRequest = request.url ===
            "/v1/openai/responses/companion-resident-program"
          ? buildCompanionResidentProviderRequest(
              body.residentProgram as CompanionResidentProviderMenu)
          : request.url ===
            "/v1/openai/responses/companion-program"
          ? buildCompanionProgramProviderRequest(body.program as CompanionProgramMenu)
          : request.url ===
            "/v1/openai/responses/minecraft-shelter"
          ? buildMinecraftShelterProviderRequest(
              body.shelter as ShelterProviderInput)
          : request.url === "/v1/openai/responses/monitor"
          ? buildResponsesMonitorProviderRequest(
              body.monitor as ResponsesMonitorProviderInput)
          : buildResponsesActionProviderRequest(
              body.menu as ResponsesActionProviderMenu);
        const grant = responsesActionGrants.get(requesterRef);
        // Generated code is a longer, persistent child mission. A legacy
        // one-choice grant or an uncapped development session cannot fund it.
        if ((request.url === "/v1/openai/responses/companion-program" ||
             request.url === "/v1/openai/responses/companion-resident-program") &&
            (grant?.kind !== "development_session" || !grant.costBudget ||
              !grant.contractRequestId)) {
          sendJson(response, 409, { ok: false,
            error: "responses_companion_program_owner_approval_required" });
          return;
        }
        if (grant?.costBudget?.state().blocked) {
          sendJson(response, 409, { ok: false,
            error: "responses_action_budget_usage_uncertain" });
          return;
        }
        if (!grant || grant.expiresAt <= performance.now() ||
            grant.model !== providerRequest.model || grant.remainingCalls < 1) {
          sendJson(response, 409, { ok: false,
            error: "responses_action_owner_approval_required" });
          return;
        }
        const persistBudget = (): boolean => {
          if (!grant.continuationLedger) return true;
          const budget = grant.costBudget?.state();
          if (!budget || !grant.continuationLedger.persist({
            remainingCalls: grant.remainingCalls,
            settledMicros: budget.settledMicros,
            heldMicros: budget.heldMicros,
            blocked: budget.blocked,
          })) {
            grant.revoked = true;
            return false;
          }
          return true;
        };
        // Reserve before credential lookup or network I/O. Unknown outcomes
        // consume one slot, so retries cannot create unapproved extra spend.
        grant.remainingCalls -= 1;
        if (!persistBudget()) {
          sendJson(response, 409, { ok: false,
            error: "responses_action_budget_record_unavailable" });
          return;
        }
        const key = await input.resolveOpenAiApiKey?.(requesterRef, grant.ownerSessionId);
        if (!key || typeof fetchImpl !== "function") {
          sendJson(response, 409, { ok: false, error: "responses_action_credential_unavailable" });
          return;
        }
        const grantStillCurrent = () => !response.destroyed && !grant.revoked &&
          responsesActionGrants.get(requesterRef) === grant &&
          grant.expiresAt > performance.now();
        const contractStillCurrent = async () => {
          if (!grant.contractRequestId) return true;
          try { return await input.validateContractResponsesGrant?.(
            grant.contractRequestId, grant.ownerSessionId) === true; }
          catch { return false; }
        };
        if (!grantStillCurrent()) {
          sendJson(response, 409, { ok: false,
            error: "responses_action_owner_approval_required" });
          return;
        }
        if (!(await contractStillCurrent())) {
          grant.revoked = true;
          sendJson(response, 409, { ok: false,
            error: "responses_action_contract_not_current" });
          return;
        }
        const costBudget = grant.costBudget;
        let costRequestId: string | null = null;
        const markCostUnknown = () => {
          if (costRequestId && costBudget) {
            costBudget.markUnknown(costRequestId);
            persistBudget();
          }
        };
        if (costBudget) {
          // Count the exact model input before reserving. This call cannot
          // dispatch a model response; a failed count never authorizes one.
          let countResponse: Response;
          try {
            countResponse = await fetchImpl(OPENAI_RESPONSES_INPUT_TOKENS_URL, {
              method: "POST",
              headers: { Authorization: `Bearer ${key}`,
                "Content-Type": "application/json" },
              body: JSON.stringify({ model: providerRequest.model,
                input: providerRequest.input, tools: providerRequest.tools,
                parallel_tool_calls: providerRequest.parallel_tool_calls,
                text: providerRequest.text }),
              signal: AbortSignal.timeout(8_000),
            });
          } catch {
            sendJson(response, 502, { ok: false, error: "responses_action_input_count_unavailable" });
            return;
          }
          let countText = "";
          if (countResponse.ok &&
              Number(countResponse.headers.get("content-length")) <= 1_024) {
            const countReader = countResponse.body?.getReader();
            if (countReader) {
              const chunks: Uint8Array[] = [];
              let countBytes = 0;
              try {
                for (;;) {
                  const chunk = await countReader.read();
                  if (chunk.done) break;
                  countBytes += chunk.value.byteLength;
                  if (countBytes > 1_024) {
                    await countReader.cancel();
                    break;
                  }
                  chunks.push(chunk.value);
                }
              } catch { countBytes = 1_025; }
              finally { countReader.releaseLock(); }
              if (countBytes <= 1_024)
                countText = Buffer.concat(chunks).toString("utf8");
            }
          }
          let count: unknown;
          try { count = JSON.parse(countText); } catch { count = null; }
          const counted = count as { object?: unknown; input_tokens?: unknown } | null;
          if (countText.length > 1_024 || counted?.object !== "response.input_tokens" ||
              !Number.isSafeInteger(counted.input_tokens)) {
            sendJson(response, 502, { ok: false, error: "responses_action_input_count_unavailable" });
            return;
          }
          if (!grantStillCurrent()) {
            sendJson(response, 409, { ok: false,
              error: "responses_action_owner_approval_required" });
            return;
          }
          costRequestId = crypto.randomUUID();
          try {
            costBudget.reserve(costRequestId, counted.input_tokens as number,
              providerRequest.max_output_tokens);
            if (!persistBudget()) {
              sendJson(response, 409, { ok: false,
                error: "responses_action_budget_record_unavailable" });
              return;
            }
          } catch (error) {
            costRequestId = null;
            sendJson(response, 409, { ok: false,
              error: error instanceof Error &&
                error.message === "responses_action_budget_exhausted"
                ? error.message : "responses_action_budget_not_current" });
            return;
          }
        }
        if (!grantStillCurrent()) {
          if (costBudget && costRequestId) {
            costBudget.releaseBeforeDispatch(costRequestId);
            persistBudget();
          }
          sendJson(response, 409, { ok: false,
            error: "responses_action_owner_approval_required" });
          return;
        }
        if (!(await contractStillCurrent()) || !grantStillCurrent()) {
          if (costBudget && costRequestId) {
            costBudget.releaseBeforeDispatch(costRequestId);
            persistBudget();
          }
          grant.revoked = true;
          sendJson(response, 409, { ok: false,
            error: "responses_action_contract_not_current" });
          return;
        }
        let providerResponse: Response;
        try {
          providerResponse = await fetchImpl(OPENAI_RESPONSES_ACTION_URL, {
            method: "POST",
            headers: { Authorization: `Bearer ${key}`,
              "Content-Type": "application/json" },
            body: JSON.stringify(providerRequest),
            // Monitoring is an attended, no-action interpretation. Give its
            // short model response time beyond the separate input-count read;
            // the MCP caller retains a 30-second overall broker deadline.
            signal: AbortSignal.timeout(request.url ===
              "/v1/openai/responses/monitor" || request.url ===
              "/v1/openai/responses/minecraft-shelter" || request.url ===
              "/v1/openai/responses/companion-program" || request.url ===
              "/v1/openai/responses/companion-resident-program"
              ? 30_000 : 8_000),
          });
        } catch {
          markCostUnknown();
          sendJson(response, 502, { ok: false, error: "responses_action_provider_network_error" });
          return;
        }
        if (!providerResponse.ok) {
          markCostUnknown();
          sendJson(response, 502, { ok: false,
            error: `responses_action_provider_http_${providerResponse.status}` });
          return;
        }
        if (Number(providerResponse.headers.get("content-length")) >
            MAX_RESPONSES_ACTION_BYTES) {
          markCostUnknown();
          sendJson(response, 502, { ok: false, error: "responses_action_response_oversize" });
          return;
        }
        const reader = providerResponse.body?.getReader();
        if (!reader) {
          markCostUnknown();
          sendJson(response, 502, { ok: false, error: "responses_action_response_invalid" });
          return;
        }
        const chunks: Uint8Array[] = [];
        let bytes = 0;
        try {
          for (;;) {
            const chunk = await reader.read();
            if (chunk.done) break;
            bytes += chunk.value.byteLength;
            if (bytes > MAX_RESPONSES_ACTION_BYTES) {
              await reader.cancel();
              markCostUnknown();
              sendJson(response, 502, { ok: false,
                error: "responses_action_response_oversize" });
              return;
            }
            chunks.push(chunk.value);
          }
        } finally { reader.releaseLock(); }
        let providerPayload: unknown;
        try { providerPayload = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
        catch {
          markCostUnknown();
          sendJson(response, 502, { ok: false, error: "responses_action_response_invalid" });
          return;
        }
        if (costBudget && costRequestId) {
          const payload = providerPayload as { model?: unknown; service_tier?: unknown;
            usage?: { input_tokens?: unknown; output_tokens?: unknown } } | null;
          const usage = {
            model: payload?.model as string,
            serviceTier: payload?.service_tier as "default",
            inputTokens: payload?.usage?.input_tokens as number,
            outputTokens: payload?.usage?.output_tokens as number,
          };
          try {
            costBudget.settle(costRequestId, usage);
            if (!persistBudget()) {
              sendJson(response, 409, { ok: false,
                error: "responses_action_budget_record_unavailable" });
              return;
            }
          } catch {
            const mismatch = costBudget.usageMismatch(costRequestId, usage);
            sendJson(response, 502, { ok: false,
              error: mismatch === null
                ? "responses_action_budget_usage_uncertain"
                : `responses_action_budget_usage_uncertain_${mismatch}` });
            return;
          }
        }
        if (!grantStillCurrent()) {
          sendJson(response, 409, { ok: false,
            error: "responses_action_owner_approval_required" });
          return;
        }
        if (!(await contractStillCurrent()) || !grantStillCurrent()) {
          grant.revoked = true;
          sendJson(response, 409, { ok: false,
            error: "responses_action_contract_not_current" });
          return;
        }
        sendJson(response, 200, projectResponsesActionChoiceReply(providerPayload,
          request.url === "/v1/openai/responses/companion-program" ? 20_000 : 1_024));
        return;
      }
      if (request.url === "/v1/openai/realtime/client-secret") {
        const openAiApiKey = input.resolveOpenAiApiKey
          ? await input.resolveOpenAiApiKey(typeof body.safetyIdentifier === "string" ? body.safetyIdentifier : "")
          : input.openAiApiKey?.trim();
        if (!openAiApiKey || typeof fetchImpl !== "function") {
          sendJson(response, 409, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_provider_unavailable",
          });
          return;
        }
        const model = typeof body.model === "string" ? body.model.trim() : "";
        const voice = typeof body.voice === "string" ? body.voice.trim() : "";
        const safetyIdentifier = typeof body.safetyIdentifier === "string"
          ? body.safetyIdentifier.trim()
          : "";
        if (!/^gpt-realtime(?:-[A-Za-z0-9._-]+)?$/u.test(model)) {
          throw new Error("openai_realtime_model_invalid");
        }
        if (voice && !/^[A-Za-z0-9._-]{1,64}$/u.test(voice)) {
          throw new Error("openai_realtime_voice_invalid");
        }
        if (
          safetyIdentifier &&
          !/^[A-Za-z0-9._:-]{8,128}$/u.test(safetyIdentifier)
        ) {
          throw new Error("openai_realtime_safety_identifier_invalid");
        }
        const session: Record<string, unknown> = { type: "realtime", model };
        if (voice) session.audio = { output: { voice } };
        const headers: Record<string, string> = {
          Authorization: `Bearer ${openAiApiKey}`,
          "Content-Type": "application/json",
        };
        if (safetyIdentifier) {
          headers["OpenAI-Safety-Identifier"] = safetyIdentifier;
        }
        let providerResponse: Response;
        try {
          providerResponse = await fetchImpl(OPENAI_REALTIME_CLIENT_SECRETS_URL, {
            method: "POST",
            headers,
            body: JSON.stringify({ session }),
            signal: AbortSignal.timeout(OPENAI_REALTIME_TIMEOUT_MS),
          });
        } catch {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_provider_network_error",
          });
          return;
        }
        if (!providerResponse.ok) {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: `openai_realtime_provider_http_${providerResponse.status}`,
          });
          return;
        }
        const providerPayload = await providerResponse.json().catch(() => null) as
          | Record<string, unknown>
          | null;
        const clientSecretRecord = providerPayload?.client_secret &&
          typeof providerPayload.client_secret === "object"
          ? providerPayload.client_secret as Record<string, unknown>
          : {};
        const ephemeralClientSecret = [
          providerPayload?.value,
          providerPayload?.secret,
          clientSecretRecord.value,
          clientSecretRecord.secret,
        ].find((value): value is string =>
          typeof value === "string" && Boolean(value.trim())
        )?.trim() ?? "";
        if (!ephemeralClientSecret) {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_client_secret_missing",
          });
          return;
        }
        const providerSessionRef = [
          providerPayload?.id,
          providerPayload?.session_id,
          providerPayload?.provider_session_ref,
        ].find((value): value is string =>
          typeof value === "string" && Boolean(value.trim())
        )?.trim() ?? null;
        const expiresAtMsValue = providerPayload?.expires_at_ms ??
          clientSecretRecord.expires_at_ms;
        const expiresAtSecondsValue = providerPayload?.expires_at ??
          clientSecretRecord.expires_at;
        const expiresAtMs = typeof expiresAtMsValue === "number" &&
          Number.isFinite(expiresAtMsValue)
          ? Math.trunc(expiresAtMsValue)
          : typeof expiresAtSecondsValue === "number" &&
              Number.isFinite(expiresAtSecondsValue)
            ? Math.trunc(expiresAtSecondsValue * 1_000)
            : null;
        sendJson(response, 200, {
          schema: BROKER_SCHEMA,
          ok: true,
          providerSessionRef,
          ephemeralClientSecret,
          ephemeralClientSecretExpiresAtMs: expiresAtMs,
        });
        return;
      }
      if (request.url === "/v1/openai/realtime/sdp") {
        const openAiApiKey = input.resolveOpenAiApiKey
          ? await input.resolveOpenAiApiKey(typeof body.safetyIdentifier === "string" ? body.safetyIdentifier : "")
          : input.openAiApiKey?.trim();
        if (!openAiApiKey || typeof fetchImpl !== "function") {
          sendJson(response, 409, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_provider_unavailable",
          });
          return;
        }
        const offerSdp = typeof body.offerSdp === "string" ? body.offerSdp : "";
        const model = typeof body.model === "string" ? body.model.trim() : "";
        const voice = typeof body.voice === "string" ? body.voice.trim() : "";
        const safetyIdentifier = typeof body.safetyIdentifier === "string"
          ? body.safetyIdentifier.trim()
          : "";
        if (!/^v=0(?:\r?\n)/u.test(offerSdp) || offerSdp.length > 256_000) {
          throw new Error("realtime_sdp_offer_invalid");
        }
        if (!/^gpt-realtime(?:-[A-Za-z0-9._-]+)?$/u.test(model)) {
          throw new Error("openai_realtime_model_invalid");
        }
        if (!/^[A-Za-z0-9._-]{1,64}$/u.test(voice)) {
          throw new Error("openai_realtime_voice_invalid");
        }
        if (
          safetyIdentifier &&
          !/^[A-Za-z0-9._:-]{8,128}$/u.test(safetyIdentifier)
        ) {
          throw new Error("openai_realtime_safety_identifier_invalid");
        }
        const form = new FormData();
        form.set("sdp", offerSdp);
        form.set(
          "session",
          JSON.stringify(buildHelixRealtimeProviderSession(model, voice)),
        );
        const headers: Record<string, string> = {
          Authorization: `Bearer ${openAiApiKey}`,
        };
        if (safetyIdentifier) {
          headers["OpenAI-Safety-Identifier"] = safetyIdentifier;
        }
        let providerResponse: Response;
        try {
          providerResponse = await fetchImpl(OPENAI_REALTIME_CALLS_URL, {
            method: "POST",
            headers,
            body: form,
            signal: AbortSignal.timeout(15_000),
          });
        } catch {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_provider_network_error",
          });
          return;
        }
        const answerSdp = await providerResponse.text().catch(() => "");
        if (!providerResponse.ok) {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: `openai_realtime_provider_http_${providerResponse.status}`,
          });
          return;
        }
        if (!/^v=0(?:\r?\n)/u.test(answerSdp) || answerSdp.length > 256_000) {
          sendJson(response, 502, {
            schema: BROKER_SCHEMA,
            ok: false,
            error: "openai_realtime_answer_sdp_invalid",
          });
          return;
        }
        const location = providerResponse.headers.get("location");
        const providerCallId = location?.match(
          /(?:^|\/)(rtc_[A-Za-z0-9_-]{6,160})(?:[/?#]|$)/u,
        )?.[1] ?? null;
        sendJson(response, 200, {
          schema: BROKER_SCHEMA,
          ok: true,
          answerSdp,
          providerCallId,
        });
        return;
      }
      sendJson(response, 404, { ok: false, error: "broker_route_unknown" });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "broker_failed";
      sendJson(response, 400, { ok: false, error: reason });
    }
  });
  server.on("clientError", (_error, socket) => socket.destroy());
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });
  const address = server.address() as AddressInfo;
  let closed = false;
  return Object.freeze({
    origin: `http://127.0.0.1:${address.port}`,
    token,
    activeKeyId,
    // A dynamic native connection can be configured after service startup.
    // Each call still resolves and checks its credential before provider access.
    openAiRealtimeAvailable: Boolean(openAiApiKey || input.resolveOpenAiApiKey),
    authorizeResponsesActionChoiceOnce: ({ requesterRef, ownerSessionId, model,
      lifetimeMs = 120_000 }) => {
      if (closed || !/^requester:responses-action:[a-f0-9]{20}$/u.test(requesterRef) ||
          !/^account_session:[0-9a-f-]{36}$/iu.test(ownerSessionId) ||
          !/^gpt-[A-Za-z0-9._-]{1,64}$/u.test(model) ||
          !Number.isSafeInteger(lifetimeMs) || lifetimeMs < 1_000 ||
          lifetimeMs > 120_000) return false;
      const previous = responsesActionGrants.get(requesterRef);
      if (previous) {
        previous.revoked = true;
        previous.continuationLedger?.close();
      }
      responsesActionGrants.set(requesterRef, { ownerSessionId, model,
        expiresAt: performance.now() + lifetimeMs,
        expiresAtIso: new Date(Date.now() + lifetimeMs).toISOString(),
        remainingCalls: 1, maxCalls: 1, kind: "single_choice" });
      return true;
    },
    authorizeResponsesActionSession: ({ requesterRef, ownerSessionId, model,
      lifetimeMs, maxCalls, costLimit, contractRequestId, continuationLedger }) => {
      if (closed || !/^requester:responses-action:[a-f0-9]{20}$/u.test(requesterRef) ||
          !/^account_session:[0-9a-f-]{36}$/iu.test(ownerSessionId) ||
          !/^gpt-[A-Za-z0-9._-]{1,64}$/u.test(model) ||
          !Number.isSafeInteger(lifetimeMs) || lifetimeMs < 60_000 ||
          lifetimeMs > 24 * 60 * 60_000 || !Number.isSafeInteger(maxCalls) ||
          maxCalls < 1 || maxCalls > 5_000) return false;
      if (contractRequestId !== undefined &&
          (!costLimit || !/^[0-9a-f-]{36}$/iu.test(contractRequestId))) return false;
      if (continuationLedger && (!contractRequestId || !costLimit ||
          continuationLedger.state.remainingCalls < 1 ||
          continuationLedger.state.remainingCalls > maxCalls ||
          continuationLedger.expiresAtMs <= Date.now())) return false;
      let costBudget: ResponsesActionCostBudget | undefined;
      if (costLimit) {
        if (costLimit.rate.model !== model ||
            costLimit.rate.verifiedUntilMs < Date.now() + lifetimeMs) return false;
        try { costBudget = new ResponsesActionCostBudget(
          costLimit.maximumMicros, costLimit.rate,
          continuationLedger?.state); }
        catch { return false; }
      }
      const previous = responsesActionGrants.get(requesterRef);
      if (previous) {
        previous.revoked = true;
        previous.continuationLedger?.close();
      }
      responsesActionGrants.set(requesterRef, { ownerSessionId, model,
        expiresAt: performance.now() + lifetimeMs,
        expiresAtIso: new Date(Date.now() + lifetimeMs).toISOString(),
        remainingCalls: continuationLedger?.state.remainingCalls ?? maxCalls,
        maxCalls, kind: "development_session",
        ...(costBudget ? { costBudget } : {}),
        ...(contractRequestId ? { contractRequestId } : {}),
        ...(continuationLedger ? { continuationLedger } : {}) });
      return true;
    },
    responsesActionSessionState: (requesterRef, ownerSessionId) => {
      const grant = responsesActionGrants.get(requesterRef);
      if (!grant || closed || grant.revoked || grant.ownerSessionId !== ownerSessionId ||
          grant.expiresAt <= performance.now() ||
          grant.remainingCalls < 1) {
        if (grant?.expiresAt && grant.expiresAt <= performance.now()) {
          grant.continuationLedger?.close();
          responsesActionGrants.delete(requesterRef);
        }
        return { active: false, remainingCalls: 0, maxCalls: 0, expiresAt: null,
          kind: null, model: null, costBudget: null, contractRequestId: null };
      }
      const budgetState = grant.costBudget?.state() ?? null;
      return { active: budgetState === null ||
          (!budgetState.blocked && budgetState.remainingMicros > 0),
        remainingCalls: grant.remainingCalls,
        maxCalls: grant.maxCalls, expiresAt: grant.expiresAtIso,
        kind: grant.kind, model: grant.model,
        costBudget: budgetState,
        contractRequestId: grant.contractRequestId ?? null };
    },
    responsesActionProviderKeyAvailable: async (requesterRef, ownerSessionId) => {
      if (closed || !/^requester:responses-action:[a-f0-9]{20}$/u.test(requesterRef) ||
          !/^account_session:[0-9a-f-]{36}$/iu.test(ownerSessionId)) return false;
      try { return Boolean((await input.resolveOpenAiApiKey?.(
        requesterRef, ownerSessionId))?.trim()); }
      catch { return false; }
    },
    revokeResponsesActionSession: (requesterRef) => {
      const grant = responsesActionGrants.get(requesterRef);
      if (grant) {
        grant.revoked = true;
        if (grant.continuationLedger && !grant.continuationLedger.stop()) return false;
        grant.continuationLedger?.close();
      }
      responsesActionGrants.delete(requesterRef);
      return true;
    },
    close: async () => {
      if (closed) return;
      closed = true;
      for (const grant of responsesActionGrants.values())
        grant.continuationLedger?.close();
      responsesActionGrants.clear();
      try {
        await new Promise<void>((resolve, reject) =>
          server.close((error) => error ? reject(error) : resolve()),
        );
      } finally {
        activeKey.fill(0);
      }
    },
  });
};
