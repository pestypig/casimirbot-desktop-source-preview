import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { DesktopMcpTunnelScope, DesktopMcpTunnelStatus } from
  "../../../shared/desktop-mcp-tunnel";
import { buildHelixAccountCapabilityPolicy,
  isHelixUserWorkstationControlVisible,
  resolveHelixAccountPanelAccess, type HelixAccountType } from
  "../../../shared/helix-account-session";
import { HELIX_REGISTERED_WORKSTATION_PANEL_IDS } from
  "../../../shared/helix-workstation-panel-ids.generated";
import { parsePrivateClockBrokerRequest, validatePrivateClockBrokerReceipt,
  type PrivateClockBrokerHandler } from "./environment-private-clock-broker";
import { discordPersonalSessionIdSchema, discordPersonalStreamId } from
  "../../../shared/discord-stream-selection";
import { setupContractDiscordStreamStateSchema } from
  "../../../shared/helix-setup-contract-discord-facts";
import { personalMcpVoiceOperationSchema,
  personalMcpVoiceResultSchemas,
  type PersonalMcpVoiceProof } from
  "../../../shared/personal-mcp-voice-contract";

const BROKER_SCHEMA = "casimir_desktop_mcp_tunnel_transition_broker/1" as const;
const REQUEST_SCHEMA = "casimir_desktop_mcp_tunnel_transition_request/1" as const;
const PRESENT_REQUEST_SCHEMA = "casimir_desktop_workstation_present_request/2" as const;
const PERSONAL_PRESENT_REQUEST_SCHEMA = "casimir_desktop_personal_workstation_present_request/1" as const;
const SETUP_TUNNEL_READ_SCHEMA = "casimir_setup_contract_tunnel_read/1" as const;
const SETUP_RESPONSES_READ_SCHEMA = "casimir_setup_contract_responses_read/1" as const;
const SETUP_RESPONSES_APPLY_SCHEMA = "casimir_setup_contract_responses_apply/1" as const;
const SETUP_CODEX_GRANTS_READ_SCHEMA = "casimir_setup_contract_codex_grants_read/1" as const;
const SETUP_DISCORD_DESTINATIONS_READ_SCHEMA =
  "casimir_setup_contract_discord_destinations_read/1" as const;
const SETUP_DISCORD_STREAM_READ_SCHEMA =
  "casimir_setup_contract_discord_stream_read/1" as const;
const PERSONAL_VOICE_CONTROL_SCHEMA =
  "casimir_personal_mcp_voice_control_broker/1" as const;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/u;
const REF_PATTERN = /^[A-Za-z0-9:._-]{8,180}$/u;
const ACCOUNT_SESSION_PATTERN = /^account_session:[A-Za-z0-9-]{8,128}$/u;
const PERSONAL_SETUP_CONTRACT_SESSION_PATTERN = /^personal_mcp_grant:[a-f0-9]{64}$/u;
const PROFILE_ID_PATTERN = /^[A-Za-z0-9:|._-]{1,320}$/u;
const DEVICE_ID_PATTERN = /^desktop_device_[A-Za-z0-9_-]{22}$/u;
const INSTALLATION_ID_PATTERN = /^desktop_install_[a-f0-9]{32}$/u;
const PANEL_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/u;
const TARGET_ID_PATTERN = /^[A-Za-z0-9._:-]{8,220}$/u;
const CONTROL_ID_PATTERN = /^[A-Za-z0-9._:/-]{8,220}$/u;
const PRESENTABLE_PANEL_IDS = new Set<string>(HELIX_REGISTERED_WORKSTATION_PANEL_IDS);
const MAX_REQUEST_BYTES = 16 * 1_024;

export type DesktopMcpTunnelTransitionBrokerRequest = Readonly<{
  schema: typeof REQUEST_SCHEMA;
  transitionRequestRef: string;
  delegationRef: string;
  accountSessionId: string;
  targetScope: DesktopMcpTunnelScope;
  delegationExpiresAt: string;
}>;

export type DesktopMcpTunnelTransitionBroker = Readonly<{
  origin: string;
  token: string;
  close: () => Promise<void>;
  setSetupContractResponsesApplyHandler: (handler: DesktopSetupContractResponsesApplyHandler | undefined) => void;
}>;

export type DesktopWorkstationPresentRequest = Readonly<{
  schema: typeof PRESENT_REQUEST_SCHEMA;
  presentationRequestRef: string;
  accountSessionId: string;
  panelId: string;
  targetId?: string;
  controlId?: string;
}>;

export type DesktopPersonalMcpPresentRequest = Readonly<{
  schema: typeof PERSONAL_PRESENT_REQUEST_SCHEMA;
  presentationRequestRef: string;
  profileId: string;
  deviceId: string;
  installationId: string;
  panelId: string;
  controlId?: string;
  targetId?: string;
}>;

export const isDesktopWorkstationPresentationAllowed = (
  accountType: HelixAccountType,
  request: Pick<DesktopWorkstationPresentRequest, "panelId" | "targetId">,
): boolean =>
  PRESENTABLE_PANEL_IDS.has(request.panelId) &&
  resolveHelixAccountPanelAccess(
    buildHelixAccountCapabilityPolicy(accountType), request.panelId,
  ).state === "available" &&
  (request.targetId !== "full-harness-trust" || accountType === "developer");

export const isDesktopPersonalWorkstationPresentationAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string }> | null,
  installation: Readonly<{ deviceId: string; installationId: string }>,
  request: DesktopPersonalMcpPresentRequest,
): boolean =>
  account?.accountType === "user" &&
  account.profileId === request.profileId &&
  installation.deviceId === request.deviceId &&
  installation.installationId === request.installationId &&
  (request.panelId === "agent-access" &&
    /^setup-contract-review:[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
      .test(request.targetId ?? "") && request.controlId === undefined ||
    request.targetId === undefined && typeof request.controlId === "string" &&
      isHelixUserWorkstationControlVisible(request.controlId) &&
      (request.controlId.startsWith(`workstation.panel.${request.panelId}.`) ||
        request.controlId.startsWith(`workstation.panel.${request.panelId}:`))) &&
  isDesktopWorkstationPresentationAllowed("user", request);

export type DesktopPersonalMcpInstallationCheck = Readonly<{
  profileId: string;
  sessionId: string;
  deviceId: string;
  installationId: string;
}>;

export type DesktopSetupContractTunnelReadRequest = Readonly<{
  schema: typeof SETUP_TUNNEL_READ_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
}>;

export type DesktopSetupContractTunnelReadResult = Readonly<{
  scope: DesktopMcpTunnelScope;
  status: DesktopMcpTunnelStatus;
  ready: boolean;
}>;

export type DesktopSetupContractResponsesReadRequest = Readonly<{
  schema: typeof SETUP_RESPONSES_READ_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
}>;

export type DesktopSetupContractResponsesApplyRequest = Readonly<{
  schema: typeof SETUP_RESPONSES_APPLY_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
  requestId: string;
}>;

export type DesktopSetupContractResponsesApplyHandler = (
  request: DesktopSetupContractResponsesApplyRequest,
) => Promise<Readonly<{ status: "approved" | "not_ready";
  contractRequestId?: string; maximumMicros?: number; expiresAt?: string | null }>>;

export type DesktopSetupContractResponsesReadResult = Readonly<{
  status: "active" | "inactive";
  profileRef: string;
  allowanceKind: "single_choice" | "development_session" | null;
  active: boolean;
  remainingCalls: number;
  maxCalls: number;
  expiresAt: string | null;
  kind: "single_choice" | "development_session" | null;
  model: string | null;
  contractRequestId: string | null;
  providerConfigured: boolean;
  costBudget: Readonly<{ maximumMicros: number; settledMicros: number;
    heldMicros: number; remainingMicros: number; blocked: boolean;
    rateRevision: string }> | null;
}>;

export type DesktopSetupContractCodexGrantsReadRequest = Readonly<{
  schema: typeof SETUP_CODEX_GRANTS_READ_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
}>;

export type DesktopSetupContractCodexGrantsReadResult = Readonly<{
  profileRef: string;
  deviceRef: string;
  grants: ReadonlyArray<Readonly<{ sourceRef: string }>>;
}>;

export type DesktopSetupContractDiscordDestinationsReadRequest = Readonly<{
  schema: typeof SETUP_DISCORD_DESTINATIONS_READ_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
}>;

export type DesktopSetupContractDiscordDestinationsReadResult = Readonly<{
  profileRef: string;
  deviceRef: string;
  destinations: ReadonlyArray<Readonly<{
    sessionId: string;
    guildId: string;
    channelId: string;
  }>>;
}>;

export type DesktopSetupContractDiscordStreamReadRequest = Readonly<{
  schema: typeof SETUP_DISCORD_STREAM_READ_SCHEMA;
  profileId: string;
  accountSessionId: string;
  deviceId: string;
  sessionId: string;
}>;

export type DesktopPersonalMcpVoiceControlRequest = Readonly<{
  schema: typeof PERSONAL_VOICE_CONTROL_SCHEMA;
  profileId: string; accountSessionId: string; deviceId: string;
  taskRef: string;
  operation: PersonalMcpVoiceProof["operation"];
}>;

/** The broker's bearer never substitutes for the current native owner. */
export const isDesktopSetupContractTunnelReadAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractTunnelReadRequest,
): boolean => account?.accountType === "developer" &&
  account.profileId === request.profileId &&
  account.sessionId === request.accountSessionId &&
  deviceId === request.deviceId;

export const isDesktopSetupContractResponsesReadAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractResponsesReadRequest,
  verifiedPersonalOwnerSessionId: string | null = null,
): boolean => account?.profileId === request.profileId &&
  deviceId === request.deviceId &&
  (account.accountType === "developer"
    ? account.sessionId === request.accountSessionId
    : account.accountType === "user" &&
      PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(request.accountSessionId) &&
      verifiedPersonalOwnerSessionId === request.accountSessionId);

export const isDesktopSetupContractResponsesApplyAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractResponsesApplyRequest,
  verifiedPersonalOwnerSessionId: string | null = null,
): boolean => account?.profileId === request.profileId &&
  deviceId === request.deviceId &&
  (account.accountType === "developer"
    ? account.sessionId === request.accountSessionId
    : account.accountType === "user" &&
      PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(request.accountSessionId) &&
      verifiedPersonalOwnerSessionId === request.accountSessionId);

export const isDesktopSetupContractCodexGrantsReadAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractCodexGrantsReadRequest,
  verifiedPersonalOwnerSessionId: string | null = null,
): boolean => account?.profileId === request.profileId &&
  deviceId === request.deviceId &&
  (account.accountType === "developer"
    ? account.sessionId === request.accountSessionId
    : account.accountType === "user" &&
      PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(request.accountSessionId) &&
      verifiedPersonalOwnerSessionId === request.accountSessionId);

export const isDesktopSetupContractDiscordDestinationsReadAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractDiscordDestinationsReadRequest,
  verifiedPersonalOwnerSessionId: string | null = null,
): boolean => account?.accountType === "user" &&
  account.profileId === request.profileId &&
  deviceId === request.deviceId &&
  PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(request.accountSessionId) &&
  verifiedPersonalOwnerSessionId === request.accountSessionId;

export const isDesktopSetupContractDiscordStreamReadAllowed = (
  account: Readonly<{ accountType: HelixAccountType; profileId: string; sessionId: string }> | null,
  deviceId: string,
  request: DesktopSetupContractDiscordStreamReadRequest,
  verifiedPersonalOwnerSessionId: string | null = null,
): boolean => discordPersonalSessionIdSchema.safeParse(request.sessionId).success &&
  account?.accountType === "user" && account.profileId === request.profileId &&
  deviceId === request.deviceId &&
  PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(request.accountSessionId) &&
  verifiedPersonalOwnerSessionId === request.accountSessionId;

type DesktopMcpTunnelNativeAcceptance = Readonly<{
  nativeReceiptRef: string;
  reconnectRequired: boolean;
  catalogRefreshRequired: boolean;
  stableScopeRouting: boolean;
}>;

export class DesktopMcpTunnelTransitionBrokerAdmission {
  private readonly entries = new Map<string, {
    fingerprint: string;
    result: Promise<DesktopMcpTunnelNativeAcceptance>;
  }>();

  constructor(private readonly maxEntries = 256) {
    if (!Number.isInteger(maxEntries) || maxEntries < 8 || maxEntries > 2_048) {
      throw new Error("native_transition_admission_capacity_invalid");
    }
  }

  async admit(input: {
    request: DesktopMcpTunnelTransitionBrokerRequest;
    execute: (
      request: DesktopMcpTunnelTransitionBrokerRequest,
    ) => Promise<DesktopMcpTunnelNativeAcceptance>;
  }): Promise<DesktopMcpTunnelNativeAcceptance & {
    idempotencyReplayed: boolean;
  }> {
    const fingerprint = crypto.createHash("sha256")
      .update(JSON.stringify(input.request), "utf8")
      .digest("hex");
    const existing = this.entries.get(input.request.transitionRequestRef);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw new Error("native_transition_replay_conflict");
      }
      return {
        ...(await existing.result),
        idempotencyReplayed: true,
      };
    }
    if (this.entries.size >= this.maxEntries) {
      throw new Error("native_transition_admission_capacity_reached");
    }
    const result = input.execute(input.request);
    this.entries.set(input.request.transitionRequestRef, {
      fingerprint,
      result,
    });
    try {
      return {
        ...(await result),
        idempotencyReplayed: false,
      };
    } catch (error) {
      this.entries.delete(input.request.transitionRequestRef);
      throw error;
    }
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const parseDesktopMcpTunnelTransitionBrokerRequest = (
  value: unknown,
  nowMs = Date.now(),
): DesktopMcpTunnelTransitionBrokerRequest | null => {
  if (!isRecord(value)) return null;
  const keys = [
    "schema",
    "transitionRequestRef",
    "delegationRef",
    "accountSessionId",
    "targetScope",
    "delegationExpiresAt",
  ];
  if (
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !(key in value)) ||
    value.schema !== REQUEST_SCHEMA ||
    typeof value.transitionRequestRef !== "string" ||
    !REF_PATTERN.test(value.transitionRequestRef) ||
    typeof value.delegationRef !== "string" ||
    !REF_PATTERN.test(value.delegationRef) ||
    typeof value.accountSessionId !== "string" ||
    !ACCOUNT_SESSION_PATTERN.test(value.accountSessionId) ||
    (value.targetScope !== "full_helix_agent" &&
      value.targetScope !== "local_supervisor_coordination_and_device_check") ||
    typeof value.delegationExpiresAt !== "string"
  ) return null;
  const expiresAtMs = Date.parse(value.delegationExpiresAt);
  if (
    !Number.isFinite(expiresAtMs) ||
    expiresAtMs > nowMs + 5 * 60_000 ||
    (value.targetScope === "full_helix_agent" && expiresAtMs <= nowMs)
  ) return null;
  return Object.freeze(value as DesktopMcpTunnelTransitionBrokerRequest);
};

const readBody = async (request: http.IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.length;
    if (bytes > MAX_REQUEST_BYTES) throw new Error("transition_payload_too_large");
    chunks.push(buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
};

const authorized = (request: http.IncomingMessage, token: string): boolean => {
  const supplied = request.headers.authorization?.replace(/^Bearer /u, "") ?? "";
  if (!TOKEN_PATTERN.test(supplied) || supplied.length !== token.length) return false;
  return crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(token));
};

const send = (response: http.ServerResponse, status: number, body: unknown): void => {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
};

export const startDesktopMcpTunnelTransitionBroker = async (input: {
  onTransition: (
    request: DesktopMcpTunnelTransitionBrokerRequest,
  ) => Promise<DesktopMcpTunnelNativeAcceptance>;
  onPresent: (
    request: DesktopWorkstationPresentRequest,
  ) => Promise<{ presentReceiptRef: string }>;
  onPersonalPresent?: (
    request: DesktopPersonalMcpPresentRequest,
  ) => Promise<{ presentReceiptRef: string }>;
  // Optional and denied by default. Native composition owns current authority,
  // installed bytes, durable replay rejection and stopping on signal abort.
  onPrivateClockObserve?: PrivateClockBrokerHandler;
  onPersonalMcpProfileCheck?: (profileId: string) => Promise<boolean>;
  onPersonalMcpInstallationCheck?: (
    request: DesktopPersonalMcpInstallationCheck,
  ) => Promise<boolean>;
  onSetupContractTunnelRead?: (request: DesktopSetupContractTunnelReadRequest) =>
    Promise<DesktopSetupContractTunnelReadResult>;
  onSetupContractResponsesRead?: (request: DesktopSetupContractResponsesReadRequest) =>
    Promise<DesktopSetupContractResponsesReadResult>;
  onSetupContractCodexGrantsRead?: (request: DesktopSetupContractCodexGrantsReadRequest) =>
    Promise<DesktopSetupContractCodexGrantsReadResult>;
  onSetupContractDiscordDestinationsRead?:
    (request: DesktopSetupContractDiscordDestinationsReadRequest) =>
      Promise<DesktopSetupContractDiscordDestinationsReadResult>;
  onSetupContractDiscordStreamRead?:
    (request: DesktopSetupContractDiscordStreamReadRequest) => Promise<unknown>;
  onPersonalMcpVoiceControl?:
    (request: DesktopPersonalMcpVoiceControlRequest) => Promise<unknown>;
  token?: string;
}): Promise<DesktopMcpTunnelTransitionBroker> => {
  const token = input.token ?? crypto.randomBytes(32).toString("base64url");
  if (!TOKEN_PATTERN.test(token) || Buffer.from(token, "base64url").length !== 32) {
    throw new Error("desktop_mcp_transition_broker_token_invalid");
  }
  const admission = new DesktopMcpTunnelTransitionBrokerAdmission();
  let responsesApplyHandler: DesktopSetupContractResponsesApplyHandler | undefined;
  const server = http.createServer(async (request, response) => {
    if (request.socket.remoteAddress !== "127.0.0.1") {
      send(response, 403, { ok: false, error: "loopback_required" });
      return;
    }
    if (request.method !== "POST" || !authorized(request, token)) {
      send(response, 401, { ok: false, error: "broker_unauthorized" });
      return;
    }
    try {
      if (request.url === "/v1/setup-contract/responses-apply") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 5 ||
            body.schema !== SETUP_RESPONSES_APPLY_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !(ACCOUNT_SESSION_PATTERN.test(body.accountSessionId) ||
              PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId)) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId) ||
            typeof body.requestId !== "string" ||
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(body.requestId)) {
          send(response, 400, { ok: false, error: "setup_responses_apply_invalid" });
          return;
        }
        if (!responsesApplyHandler) {
          send(response, 403, { ok: false, error: "setup_responses_apply_unavailable" });
          return;
        }
        try {
          const result = await responsesApplyHandler(
            Object.freeze(body as DesktopSetupContractResponsesApplyRequest));
          if (result.status !== "approved" ||
              result.contractRequestId !== body.requestId ||
              !Number.isSafeInteger(result.maximumMicros) ||
              (result.maximumMicros ?? 0) < 1 ||
              typeof result.expiresAt !== "string" ||
              !Number.isFinite(Date.parse(result.expiresAt)) ||
              Date.parse(result.expiresAt) <= Date.now()) {
            send(response, 409, { ok: false, error: "setup_responses_apply_not_ready" });
            return;
          }
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { status: "approved", contractRequestId: result.contractRequestId,
              maximumMicros: result.maximumMicros, expiresAt: result.expiresAt },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_responses_apply_denied" });
        }
        return;
      }
      if (request.url === "/v1/setup-contract/tunnel-state") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 4 ||
            body.schema !== SETUP_TUNNEL_READ_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !ACCOUNT_SESSION_PATTERN.test(body.accountSessionId) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId)) {
          send(response, 400, { ok: false, error: "setup_tunnel_read_invalid" });
          return;
        }
        if (!input.onSetupContractTunnelRead) {
          send(response, 403, { ok: false, error: "setup_tunnel_read_unavailable" });
          return;
        }
        try {
          const state = await input.onSetupContractTunnelRead(
            Object.freeze(body as DesktopSetupContractTunnelReadRequest));
          if ((state.scope !== "full_helix_agent" &&
               state.scope !== "local_supervisor_coordination_and_device_check") ||
              !["unconfigured", "stopped", "starting", "ready", "degraded", "stopping", "blocked"]
                .includes(state.status) || typeof state.ready !== "boolean" ||
              (state.ready && state.status !== "ready")) {
            throw new Error("setup_tunnel_read_result_invalid");
          }
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { scope: state.scope, status: state.status, ready: state.ready },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_tunnel_read_denied" });
        }
        return;
      }
      if (request.url === "/v1/setup-contract/responses-state") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 4 ||
            body.schema !== SETUP_RESPONSES_READ_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !(ACCOUNT_SESSION_PATTERN.test(body.accountSessionId) ||
              PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId)) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId)) {
          send(response, 400, { ok: false, error: "setup_responses_read_invalid" });
          return;
        }
        if (!input.onSetupContractResponsesRead) {
          send(response, 403, { ok: false, error: "setup_responses_read_unavailable" });
          return;
        }
        try {
          const state = await input.onSetupContractResponsesRead(
            Object.freeze(body as DesktopSetupContractResponsesReadRequest));
          if (state.profileRef !== body.profileId ||
              !["active", "inactive"].includes(state.status) ||
              !["single_choice", "development_session", null].includes(state.allowanceKind) ||
              !["single_choice", "development_session", null].includes(state.kind) ||
              typeof state.active !== "boolean" ||
              !Number.isSafeInteger(state.remainingCalls) || state.remainingCalls < 0 ||
              !Number.isSafeInteger(state.maxCalls) || state.maxCalls < 0 ||
              (state.expiresAt !== null && typeof state.expiresAt !== "string") ||
              (state.model !== null && typeof state.model !== "string") ||
              (state.contractRequestId !== null &&
                (typeof state.contractRequestId !== "string" ||
                 !/^[0-9a-f-]{36}$/iu.test(state.contractRequestId))) ||
              typeof state.providerConfigured !== "boolean" ||
              (state.costBudget !== null &&
                (!state.costBudget ||
                 [state.costBudget.maximumMicros, state.costBudget.settledMicros,
                   state.costBudget.heldMicros, state.costBudget.remainingMicros]
                   .some(value => !Number.isSafeInteger(value) || value < 0) ||
                 state.costBudget.maximumMicros < 1 ||
                 typeof state.costBudget.blocked !== "boolean" ||
                 typeof state.costBudget.rateRevision !== "string" ||
                 state.costBudget.rateRevision.length < 1 ||
                 state.costBudget.rateRevision.length > 128))) {
            throw new Error("setup_responses_read_result_invalid");
          }
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { status: state.status, profileRef: state.profileRef,
              allowanceKind: state.allowanceKind, active: state.active,
              remainingCalls: state.remainingCalls, maxCalls: state.maxCalls,
              expiresAt: state.expiresAt, kind: state.kind, model: state.model,
              contractRequestId: state.contractRequestId,
              providerConfigured: state.providerConfigured,
              costBudget: state.costBudget === null ? null : {
                maximumMicros: state.costBudget.maximumMicros,
                settledMicros: state.costBudget.settledMicros,
                heldMicros: state.costBudget.heldMicros,
                remainingMicros: state.costBudget.remainingMicros,
                blocked: state.costBudget.blocked,
                rateRevision: state.costBudget.rateRevision },
            },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_responses_read_denied" });
        }
        return;
      }
      if (request.url === "/v1/setup-contract/codex-grants") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 4 ||
            body.schema !== SETUP_CODEX_GRANTS_READ_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !(ACCOUNT_SESSION_PATTERN.test(body.accountSessionId) ||
              PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId)) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId)) {
          send(response, 400, { ok: false, error: "setup_codex_grants_read_invalid" });
          return;
        }
        if (!input.onSetupContractCodexGrantsRead) {
          send(response, 403, { ok: false, error: "setup_codex_grants_read_unavailable" });
          return;
        }
        try {
          const state = await input.onSetupContractCodexGrantsRead(
            Object.freeze(body as DesktopSetupContractCodexGrantsReadRequest));
          const expectedDeviceRef = `desktop:${crypto.createHash("sha256")
            .update(body.deviceId).digest("hex")}`;
          if (state.profileRef !== body.profileId ||
              state.deviceRef !== expectedDeviceRef ||
              !Array.isArray(state.grants) || state.grants.length > 32 ||
              state.grants.some(grant => !grant ||
                !/^codex-thread:[0-9a-f-]{36}$/u.test(grant.sourceRef))) {
            throw new Error("setup_codex_grants_read_result_invalid");
          }
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { status: "ready", profileRef: state.profileRef,
              deviceRef: state.deviceRef,
              grants: state.grants.map(grant => ({ sourceRef: grant.sourceRef })) },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_codex_grants_read_denied" });
        }
        return;
      }
      if (request.url === "/v1/setup-contract/discord-destinations") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 4 ||
            body.schema !== SETUP_DISCORD_DESTINATIONS_READ_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId)) {
          send(response, 400, { ok: false, error: "setup_discord_destinations_read_invalid" });
          return;
        }
        if (!input.onSetupContractDiscordDestinationsRead) {
          send(response, 403, { ok: false, error: "setup_discord_destinations_read_unavailable" });
          return;
        }
        try {
          const state = await input.onSetupContractDiscordDestinationsRead(
            Object.freeze(body as DesktopSetupContractDiscordDestinationsReadRequest));
          const expectedDeviceRef = `desktop:${crypto.createHash("sha256")
            .update(body.deviceId).digest("hex")}`;
          if (state.profileRef !== body.profileId ||
              state.deviceRef !== expectedDeviceRef ||
              !Array.isArray(state.destinations) || state.destinations.length > 32 ||
              state.destinations.some(item => !item ||
                !/^discord_session:[0-9a-f-]{36}$/iu.test(item.sessionId) ||
                !/^\d{15,22}$/u.test(item.guildId) ||
                !/^\d{15,22}$/u.test(item.channelId))) {
            throw new Error("setup_discord_destinations_read_result_invalid");
          }
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { status: "ready", profileRef: state.profileRef,
              deviceRef: state.deviceRef,
              destinations: state.destinations.map(item => ({
                sessionId: item.sessionId, guildId: item.guildId,
                channelId: item.channelId })) },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_discord_destinations_read_denied" });
        }
        return;
      }
      if (request.url === "/v1/setup-contract/discord-stream") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 5 ||
            body.schema !== SETUP_DISCORD_STREAM_READ_SCHEMA ||
            typeof body.profileId !== "string" || !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId) ||
            typeof body.deviceId !== "string" || !DEVICE_ID_PATTERN.test(body.deviceId) ||
            typeof body.sessionId !== "string" ||
            !discordPersonalSessionIdSchema.safeParse(body.sessionId).success) {
          send(response, 400, { ok: false, error: "setup_discord_stream_read_invalid" });
          return;
        }
        if (!input.onSetupContractDiscordStreamRead) {
          send(response, 403, { ok: false, error: "setup_discord_stream_read_unavailable" });
          return;
        }
        try {
          const raw = await input.onSetupContractDiscordStreamRead(
            Object.freeze(body as DesktopSetupContractDiscordStreamReadRequest));
          const parsed = setupContractDiscordStreamStateSchema.safeParse(raw);
          if (!parsed.success || parsed.data.room_id !==
              discordPersonalStreamId(body.sessionId))
            throw new Error("setup_discord_stream_read_result_invalid");
          const state = parsed.data;
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: { schema: state.schema, room_id: state.room_id,
              destination: state.destination, active: state.active,
              revision: state.revision, device_ref: state.device_ref,
              selection: state.selection, approval_expires_at: state.approval_expires_at,
              approval_duration_hours: state.approval_duration_hours,
              approval_destination_matches_current:
                state.approval_destination_matches_current,
              last_delivery: state.last_delivery ?? null },
            credential_included: false });
        } catch {
          send(response, 409, { ok: false, error: "setup_discord_stream_read_denied" });
        }
        return;
      }
      if (request.url === "/v1/personal-mcp/voice-control") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 6 ||
            body.schema !== PERSONAL_VOICE_CONTROL_SCHEMA ||
            typeof body.profileId !== "string" ||
            !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.accountSessionId !== "string" ||
            !PERSONAL_SETUP_CONTRACT_SESSION_PATTERN.test(body.accountSessionId) ||
            typeof body.deviceId !== "string" ||
            !DEVICE_ID_PATTERN.test(body.deviceId) ||
            typeof body.taskRef !== "string" ||
            !/^codex:\/\/threads\/[0-9a-f-]{36}$/u.test(body.taskRef) ||
            !personalMcpVoiceOperationSchema.safeParse(body.operation).success) {
          send(response, 400, { ok: false,
            error: "personal_mcp_voice_broker_request_invalid" });
          return;
        }
        if (!input.onPersonalMcpVoiceControl) {
          send(response, 403, { ok: false,
            error: "personal_mcp_voice_broker_unavailable" });
          return;
        }
        try {
          const result = await input.onPersonalMcpVoiceControl(
            Object.freeze(body as DesktopPersonalMcpVoiceControlRequest));
          const parsed = personalMcpVoiceResultSchemas[
            (body.operation as PersonalMcpVoiceProof["operation"]).kind]
            .safeParse(result);
          if (!parsed.success) throw new Error("personal_mcp_voice_result_invalid");
          send(response, 200, { schema: BROKER_SCHEMA, ok: true,
            state: parsed.data, credential_included: false });
        } catch {
          send(response, 409, { ok: false,
            error: "personal_mcp_voice_broker_denied" });
        }
        return;
      }
      if (request.url === "/v1/personal-mcp/active-profile") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 2 ||
            body.schema !== "casimir_personal_mcp_profile_check/1" ||
            typeof body.profileId !== "string" ||
            !PROFILE_ID_PATTERN.test(body.profileId)) {
          send(response, 400, { ok: false, error: "personal_mcp_profile_check_invalid" });
          return;
        }
        let active = false;
        try {
          active = await input.onPersonalMcpProfileCheck?.(body.profileId) ?? false;
        } catch {
          send(response, 503, { ok: false, error: "personal_mcp_profile_check_unavailable" });
          return;
        }
        send(response, 200, {
          schema: BROKER_SCHEMA, ok: true, active: active === true,
          credential_included: false,
        });
        return;
      }
      if (request.url === "/v1/personal-mcp/active-installation") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 5 ||
            body.schema !== "casimir_personal_mcp_installation_check/1" ||
            typeof body.profileId !== "string" ||
            !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.sessionId !== "string" ||
            !ACCOUNT_SESSION_PATTERN.test(body.sessionId) ||
            typeof body.deviceId !== "string" ||
            !DEVICE_ID_PATTERN.test(body.deviceId) ||
            typeof body.installationId !== "string" ||
            !INSTALLATION_ID_PATTERN.test(body.installationId)) {
          send(response, 400, { ok: false,
            error: "personal_mcp_installation_check_invalid" });
          return;
        }
        const active = await input.onPersonalMcpInstallationCheck?.({
          profileId: body.profileId, sessionId: body.sessionId,
          deviceId: body.deviceId, installationId: body.installationId,
        }).catch(() => false) ?? false;
        send(response, 200, { schema: BROKER_SCHEMA, ok: true,
          active: active === true, credential_included: false });
        return;
      }
      if (request.url === "/v1/private-clock/observe") {
        const parsed = parsePrivateClockBrokerRequest(await readBody(request).catch(() => null));
        if (!parsed) {
          send(response, 400, { ok: false, error: "private_clock_broker_request_invalid" });
          return;
        }
        if (!input.onPrivateClockObserve) {
          send(response, 403, { ok: false, error: "private_clock_broker_unavailable" });
          return;
        }
        const abort = new AbortController();
        const cancel = () => abort.abort();
        const timer = setTimeout(cancel, Math.max(0, Date.parse(parsed.expiresAt) - Date.now()));
        request.once("aborted", cancel);
        response.once("close", cancel);
        try {
          if (request.aborted || response.destroyed) cancel();
          if (abort.signal.aborted) throw Error("private_clock_broker_cancelled");
          const receipt = await input.onPrivateClockObserve(parsed, abort.signal);
          if (abort.signal.aborted || Date.now() >= Date.parse(parsed.expiresAt))
            throw Error("private_clock_broker_cancelled");
          send(response, 200, { ok: true, receipt: validatePrivateClockBrokerReceipt(parsed, receipt) });
        } catch {
          // A native error must never disclose paths, account detail or secrets.
          if (!response.destroyed) send(response, 409, { ok: false,
            error: abort.signal.aborted ? "private_clock_broker_cancelled" : "private_clock_broker_observation_failed" });
        } finally {
          clearTimeout(timer); request.off("aborted", cancel); response.off("close", cancel);
        }
        return;
      }
      if (request.url === "/v1/personal-mcp/present") {
        const body = await readBody(request);
        if (!isRecord(body) || Object.keys(body).length !== 7 ||
            body.schema !== PERSONAL_PRESENT_REQUEST_SCHEMA ||
            typeof body.presentationRequestRef !== "string" ||
            !REF_PATTERN.test(body.presentationRequestRef) ||
            typeof body.profileId !== "string" ||
            !PROFILE_ID_PATTERN.test(body.profileId) ||
            typeof body.deviceId !== "string" ||
            !DEVICE_ID_PATTERN.test(body.deviceId) ||
            typeof body.installationId !== "string" ||
            !INSTALLATION_ID_PATTERN.test(body.installationId) ||
            typeof body.panelId !== "string" ||
            !PANEL_ID_PATTERN.test(body.panelId) ||
            !PRESENTABLE_PANEL_IDS.has(body.panelId) ||
            !(typeof body.controlId === "string" &&
                CONTROL_ID_PATTERN.test(body.controlId) &&
                body.targetId === undefined ||
              typeof body.targetId === "string" &&
                TARGET_ID_PATTERN.test(body.targetId) &&
                body.controlId === undefined)) {
          throw new Error("personal_workstation_present_request_invalid");
        }
        if (!input.onPersonalPresent) {
          send(response, 403, { ok: false, error: "personal_workstation_presenter_unavailable" });
          return;
        }
        const presented = await input.onPersonalPresent(
          Object.freeze(body as DesktopPersonalMcpPresentRequest),
        );
        if (!REF_PATTERN.test(presented.presentReceiptRef)) {
          throw new Error("workstation_present_receipt_invalid");
        }
        send(response, 202, {
          schema: BROKER_SCHEMA,
          ok: true,
          accepted: true,
          presentReceiptRef: presented.presentReceiptRef,
          presentation_only: true,
          authority_granted: false,
          credential_included: false,
        });
        return;
      }
      if (request.url === "/v1/present") {
        const body = await readBody(request);
        const presentationTargetCount = Number(
          typeof (body as Record<string, unknown>)?.targetId === "string",
        ) + Number(
          typeof (body as Record<string, unknown>)?.controlId === "string",
        );
        if (
          !isRecord(body) ||
          body.schema !== PRESENT_REQUEST_SCHEMA ||
          typeof body.presentationRequestRef !== "string" ||
          !REF_PATTERN.test(body.presentationRequestRef) ||
          typeof body.accountSessionId !== "string" ||
          !ACCOUNT_SESSION_PATTERN.test(body.accountSessionId) ||
          typeof body.panelId !== "string" ||
          !PANEL_ID_PATTERN.test(body.panelId) ||
          !PRESENTABLE_PANEL_IDS.has(body.panelId) ||
          presentationTargetCount !== 1 ||
          (body.targetId !== undefined &&
            (typeof body.targetId !== "string" ||
              !TARGET_ID_PATTERN.test(body.targetId))) ||
          (body.controlId !== undefined &&
            (typeof body.controlId !== "string" ||
              !CONTROL_ID_PATTERN.test(body.controlId))) ||
          Object.keys(body).length !== 5
        ) throw new Error("workstation_present_request_invalid");
        const presented = await input.onPresent(
          Object.freeze(body as DesktopWorkstationPresentRequest),
        );
        if (!REF_PATTERN.test(presented.presentReceiptRef)) {
          throw new Error("workstation_present_receipt_invalid");
        }
        send(response, 202, {
          schema: BROKER_SCHEMA,
          ok: true,
          accepted: true,
          presentReceiptRef: presented.presentReceiptRef,
          presentation_only: true,
          authority_granted: false,
          credential_included: false,
        });
        return;
      }
      if (request.url !== "/v1/transition") {
        send(response, 404, { ok: false, error: "broker_route_not_found" });
        return;
      }
      const parsed = parseDesktopMcpTunnelTransitionBrokerRequest(
        await readBody(request),
      );
      if (!parsed) throw new Error("transition_request_invalid");
      const accepted = await admission.admit({
        request: parsed,
        execute: input.onTransition,
      });
      if (!REF_PATTERN.test(accepted.nativeReceiptRef)) {
        throw new Error("native_transition_receipt_invalid");
      }
      send(response, 202, {
        schema: BROKER_SCHEMA,
        ok: true,
        accepted: true,
        nativeReceiptRef: accepted.nativeReceiptRef,
        idempotency_replayed: accepted.idempotencyReplayed,
        native_transition_resubmitted: !accepted.idempotencyReplayed,
        reconnect_required: accepted.reconnectRequired,
        catalog_refresh_required: accepted.catalogRefreshRequired,
        stable_scope_routing: accepted.stableScopeRouting,
        response_drain_window_scheduled: !accepted.stableScopeRouting,
        credential_included: false,
        private_endpoint_included: false,
      });
    } catch (error) {
      const code = error instanceof Error
        ? error.message.trim().slice(0, 100)
        : "transition_rejected";
      send(response, 400, { ok: false, error: code || "transition_rejected" });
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
    setSetupContractResponsesApplyHandler: handler => { responsesApplyHandler = handler; },
    close: async () => {
      if (closed) return;
      closed = true;
      await new Promise<void>((resolve, reject) =>
        server.close((error) => error ? reject(error) : resolve()),
      );
    },
  });
};
