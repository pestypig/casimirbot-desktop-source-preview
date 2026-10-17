import { appendOAuthDiagnostic } from "./oauth-diagnostic-journal";
import { appendCodexMirrorDiagnostic } from "./codex-mirror-diagnostic-journal";
import { createHelixAskDiagnosticJournal } from "./helix-ask-diagnostic-journal";
import { LocalDeveloperAccess, developerKeyPair } from "./local-developer-access";
import { LocalDeveloperAccessController } from "./local-developer-access-controller";
import { readDeveloperUsbDocument, writeDeveloperUsbDocument } from "./local-developer-usb-files";
import { DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL } from "./channels";
declare const __CASIMIR_LOCAL_DEVELOPER_ACCESS__: boolean;
declare const __CASIMIR_DESKTOP_BINARY_REPOSITORY__: string;
import { resolveDesktopProfile } from "./desktop-profile";
import { shouldKeepMessageCloudOnNavigation } from "./message-cloud-navigation";
import { LiveConnectionStore } from "./live-connection-store";
import { ManagedAiDeviceLinkClient, ManagedAiNativeTextError } from "./managed-ai-device-link";
import { CivilizationRoutesKeyStore, validCivilizationRoutesKey } from "./civilization-routes-key-store";
import { CivilizationMapsBrowserKeyStore, validCivilizationMapsBrowserKey } from "./civilization-maps-browser-key-store";
import { DesktopQuitCoordinator } from "./desktop-quit-coordinator";
import { createDesktopHostedRoomConnection } from "./desktop-hosted-room-registration";
import { HostedRoomInterpreterEvaluationRunner } from
  "./hosted-room-interpreter-evaluation-runner";
import { DESKTOP_LIVE_CONNECTION_CHANNEL } from "./channels";
import { MessageCloudController, shouldThrottleRendererForMessageCloud } from "./message-cloud";
import { CodexConversationReader, codexMirrorTaskFromOwnerGrant, findInstalledCodexDesktopBinary,
  isRetryableCodexMirrorReadFailure } from "./codex-conversation-reader";
import { CodexStreamReadGrants, isCodexStreamRoomId } from "./codex-stream-read-grants";
import { discordStreamSourceRef } from "../../../shared/discord-stream-selection";
declare const __CASIMIR_PRIVATE_LOCAL_MVP__: boolean;
import { rendererLoadDiagnosticLabel, type RendererLoadDiagnostic } from "./renderer-load-diagnostic";
import { createSolarObservationSaver, isSolarObservationSaveSenderTrusted, solarObservationDialogDestination } from "./solar-observation-save";
import { roomServiceNavigationUrl } from "../../../shared/helix-room-service-navigation";
import { createPrivateEnvironmentAppOwner, readPrivateEnvironmentAccount, readPrivateEnvironmentPolicy } from "./environment-private-app";
import type { PrivateEnvironmentDesktopOwner } from "./environment-private-desktop-owner";
import { PrivateEnvironmentLifecycle } from "./environment-private-lifecycle";
import { createPrivateClockIpcHandlers } from "./environment-private-clock-ipc";
import { createPrivateClockBrokerHandler, type PrivateClockBrokerHandler } from "./environment-private-clock-broker";
import { PrivateClockMcpPermission } from "./environment-private-clock-permission";
import { createPrivateRemovalIpcHandlers } from "./environment-private-removal-ipc";
import {
  spawn,
  type ChildProcessByStdio,
} from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { RESPONSES_ACTION_PILOT_MODEL } from "../../../shared/helix-responses-action-provider-request";
import { isApprovedResponsesActionRequester, responsesActionRequesterForProfile } from
  "../../../shared/helix-responses-action-requester";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { Readable } from "node:stream";
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  safeStorage,
  screen,
  session,
  shell,
  type Session,
} from "electron";
import type { DesktopUpdateState } from "../../../shared/desktop-update";
import { parseDesktopMcpTunnelStartRequest } from
  "../../../shared/desktop-mcp-tunnel";
import {
  DESKTOP_AUTH0_ACCOUNT_LINK_CALLBACK_PATH,
  DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_SCHEMA,
} from "../../../shared/desktop-auth0-account-link";
import {
  DESKTOP_AUTH0_STEP_UP_CALLBACK_PATH,
  DESKTOP_AUTH0_STEP_UP_DEVICE_RECOVER_PATH,
  DESKTOP_AUTH0_STEP_UP_DEVICE_REGISTER_PATH,
  DESKTOP_AUTH0_STEP_UP_DEVICE_REVOKE_PATH,
  DESKTOP_AUTH0_STEP_UP_INSPECT_PATH,
  DESKTOP_AUTH0_STEP_UP_SESSION_REVOKE_PATH,
  helixStepUpCompletionProjectionSchema,
  helixStepUpPurposeSchema,
  type HelixStepUpPurpose,
} from "../../../shared/desktop-auth0-step-up";
import {
  DESKTOP_RUNTIME_SNAPSHOT_SCHEMA_VERSION,
  type RuntimeCapabilities,
} from "../../../shared/runtime-surface";
import {
  HELIX_BILLING_CHECKOUT_OPERATION_PATH,
  HELIX_BILLING_PORTAL_OPERATION_PATH,
  HELIX_BILLING_PORTAL_TARGET,
  helixBillingCheckoutOperationSchema,
  helixBillingPortalOperationSchema,
} from "../../../shared/helix-billing-entitlement";
import {
  DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL,
  DESKTOP_RUNTIME_SNAPSHOT_CHANNEL,
  DESKTOP_PRIVATE_ENVIRONMENT_STATE_CHANNEL,
  DESKTOP_PRIVATE_ENVIRONMENT_INSTALL_CHANNEL,
  DESKTOP_PRIVATE_ENVIRONMENT_INVALIDATE_CHANNEL,
  DESKTOP_PRIVATE_ENVIRONMENT_REMOVAL_STATE_CHANNEL,
  DESKTOP_PRIVATE_ENVIRONMENT_REMOVE_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_PREPARE_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_OBSERVE_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_HISTORY_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_STOP_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_PERMISSION_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_GRANT_CHANNEL,
  DESKTOP_PRIVATE_CLOCK_REVOKE_CHANNEL,
  DESKTOP_ROOM_SERVICE_OPEN_CHANNEL,
  DESKTOP_PUBLISHER_ACCOUNT_OPEN_CHANNEL,
  DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL,
  DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL,
  DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL,
  DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL,
  DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_CHANNEL,
  DESKTOP_AUTH0_ACCOUNT_LINK_OPEN_CHANNEL,
  DESKTOP_AUTH0_PROFILE_SIGN_IN_CHANNEL,
  DESKTOP_AUTH0_STEP_UP_COMPLETION_CHANNEL,
  DESKTOP_AUTH0_STEP_UP_OPEN_CHANNEL,
  DESKTOP_CODEX_PLUGIN_OPEN_CHANNEL,
  DESKTOP_CODEX_PLUGIN_STATE_CHANNEL,
  DESKTOP_MCP_TUNNEL_CLEAR_CHANNEL,
  DESKTOP_MCP_TUNNEL_CONFIGURE_CHANNEL,
  DESKTOP_MCP_TUNNEL_OPEN_ADMIN_CHANNEL,
  DESKTOP_MCP_TUNNEL_START_CHANNEL,
  DESKTOP_MCP_TUNNEL_STATE_CHANNEL,
  DESKTOP_MCP_TUNNEL_STOP_CHANNEL,
  DESKTOP_WORKSTATION_GUIDANCE_CHANNEL,
  DESKTOP_WORKSTATION_GUIDANCE_PENDING_CHANNEL,
  DESKTOP_MINECRAFT_RUN_PROFILE_STATE_CHANNEL,
  DESKTOP_MINECRAFT_RUN_PROFILE_SELECT_CHANNEL,
  DESKTOP_MINECRAFT_PLAYER_PROFILE_SELECT_CHANNEL,
  DESKTOP_MINECRAFT_RUN_PROFILE_CLEAR_CHANNEL,
  DESKTOP_ROBINHOOD_OAUTH_OPEN_CHANNEL,
  DESKTOP_TEXTURE_PACK_FRAME_CHANNEL,
  DESKTOP_TEXTURE_PACK_REVEAL_CHANNEL,
  DESKTOP_TEXTURE_PACK_SHOW_CHANNEL,
  DESKTOP_TEXTURE_PACK_STATE_CHANNEL,
  DESKTOP_TEXTURE_PACK_STOP_CHANNEL,
  DESKTOP_ENVIRONMENT_MISSION_HUD_SHOW_CHANNEL,
  DESKTOP_ENVIRONMENT_MISSION_HUD_STOP_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_SHOW_CHANNEL,
  DESKTOP_CODEX_MIRROR_SHOW_CHANNEL,
  DESKTOP_CODEX_MIRROR_READ_CHANNEL,
  DESKTOP_CODEX_STREAM_GRANTS_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_STOP_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_STATUS_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_STATE_CHANNEL,
  DESKTOP_MESSAGE_CLOUD_CLOSE_CHANNEL,
  DESKTOP_UPDATE_CHECK_CHANNEL,
  DESKTOP_UPDATE_DOWNLOAD_CHANNEL,
  DESKTOP_UPDATE_INSTALL_CHANNEL,
  DESKTOP_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_RESTART_CHANNEL,
} from "./channels";
import {
  buildCodexPluginDeepLink,
  inspectCodexPluginIntegration,
  reinspectCodexPluginIntegration,
} from "./codex-plugin";
import { DesktopUpdateController } from "./updater";
import { inspectMinecraftProcessForPrivateRestart, readPrivateDevUpdateState,
  resolvePrivateDevUpdateContext, startPrivateDevHandoff } from "./private-dev-update";
import { installDesktopSessionSecurity } from "./security";
import { clearDesktopEphemeralWebCaches } from "./web-cache-lifecycle";
import { readPreferredDesktopPort, rememberHealthyDesktopPort, reserveDesktopLoopbackPort } from "./loopback-origin";
import { DesktopMcpTunnelController } from "./mcp-tunnel";
import {
  startDesktopMcpTunnelScopeRouter,
  type DesktopMcpTunnelScopeRouter,
} from "./mcp-tunnel-scope-router";
import { DesktopMcpTunnelRecoverySupervisor } from
  "./mcp-tunnel-recovery-supervisor";
import {
  extractDesktopAuth0Callback,
  isAllowedDesktopAuth0AuthorizationUrl,
  isAllowedDesktopAuth0ProfileAuthorizationUrl,
  isAllowedDesktopAuth0StepUpAuthorizationUrl,
  shouldRegisterDesktopProtocol,
} from "./auth0-account-link";
import {
  startAuth0LoopbackCallback,
  type Auth0LoopbackCallbackLease,
} from "./auth0-loopback-callback";
import {
  buildDesktopServiceEnvironment,
  resolveDesktopRoomAuthority,
  resolveDesktopUserDataOverride,
} from "./service-environment";
import {
  installProcessOutputGuards,
  writeProcessDiagnostic,
} from "./process-output";
import { loadOrCreateDesktopProviderCredentialKeyring } from
  "./provider-credential-key";
import {
  startDesktopProviderCredentialBroker,
  type DesktopProviderCredentialBroker,
} from "./provider-credential-broker";
import {
  startDesktopFriendsPartiesCoordinationBroker,
  type DesktopFriendsPartiesCoordinationBroker,
} from "./friends-parties-coordination-broker";
import {
  startDesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBrokerRequest,
  type DesktopWorkstationPresentRequest,
} from "./mcp-tunnel-transition-broker";
import {
  autoStartConfiguredDesktopMcpTunnelReadOnly,
  DESKTOP_MCP_TRANSITION_RESPONSE_DRAIN_MS,
  executeDesktopMcpTunnelTransitionNow,
  restoreDesktopMcpTunnelReadOnly,
  startDesktopMcpTunnelForUserSession,
} from "./mcp-tunnel-transition-executor";
import {
  ensureDelegatedActiveDesktopAccount,
  parseActiveDesktopAccount,
  type ActiveDesktopAccount,
} from "./active-account-session";
import { loadOrCreateDesktopDeviceIdentity } from "./device-identity";
import { isAllowedDesktopRobinhoodAuthorizationUrl } from
  "./robinhood-oauth";
import {
  clearDesktopMinecraftRunProfile,
  inspectDesktopMinecraftRunProfile,
  saveDesktopMinecraftRunProfile,
  saveDesktopMinecraftPlayerGameDirectory,
} from "./minecraft-run-profile";
import {
  RealtimeTexturePackOverlayController,
  type TexturePackOverlayWindow,
} from "./realtime-texture-pack-overlay";
import {
  EnvironmentMissionHudController,
  type EnvironmentMissionHudWindow,
  type VerifiedMinecraftWindow,
} from "./environment-mission-hud";
import { readCurrentMinecraftPlayerStatus } from "./environment-mission-player-status";
import { probeMinecraftForeground } from "./environment-mission-foreground";
import { OwnerMissionHudFeed, buildNativeMissionHudFrame,
  ownerMissionHudSelectionSchema } from "./environment-mission-owner-feed";
import type { HelixEnvironmentMissionNativeHudIdentity } from
  "../../../shared/helix-environment-mission-native-hud";

installProcessOutputGuards();

const DESKTOP_SESSION_HEADER = "X-Casimir-Desktop-Session";
const SERVICE_HEAP_LIMIT_MB = 1_024;
const SERVICE_READY_TIMEOUT_MS = 90_000;
const SERVICE_READY_POLL_MS = 250;
const SERVICE_READY_REQUEST_TIMEOUT_MS = 1_500;
const STARTUP_LOG_MAX_BYTES = 256 * 1_024;
const DESKTOP_READY_RECEIPT_SCHEMA =
  "casimir_desktop_service_ready_receipt/1" as const;

type DesktopRuntime = {
  child: ChildProcessByStdio<null, Readable, Readable>;
  origin: string;
  secret: string;
  routesConfigSecret: string;
  startupJournal: StartupJournal;
  port: number;
  providerCredentialBroker: DesktopProviderCredentialBroker;
  liveConnectionStore: LiveConnectionStore;
  managedAiDeviceLinkClient: ManagedAiDeviceLinkClient;
  localDeveloperNativeKeys: ReturnType<typeof developerKeyPair>;
  civilizationRoutesKeyStore: CivilizationRoutesKeyStore;
  civilizationMapsBrowserKeyStore: CivilizationMapsBrowserKeyStore;
  friendsPartiesCoordinationBroker: DesktopFriendsPartiesCoordinationBroker | null;
  mcpTransitionBroker: DesktopMcpTunnelTransitionBroker;
};

type StartupJournal = {
  filePath: string;
  bytesWritten: number;
};

let desktopRuntime: DesktopRuntime | null = null;
let mcpTunnelController: DesktopMcpTunnelController | null = null;
let mcpTunnelScopeRouter: DesktopMcpTunnelScopeRouter | null = null;
let mcpTunnelRecoverySupervisor: DesktopMcpTunnelRecoverySupervisor | null = null;
let mainWindow: BrowserWindow | null = null;
let texturePackOverlayController: RealtimeTexturePackOverlayController | null = null;
let environmentMissionHudController: EnvironmentMissionHudController | null = null;
let stopEnvironmentMissionHud: (() => void) | null = null;
let messageCloudController: MessageCloudController | null = null;
let stopMessageCloud: ((reason?: string) => void) | null = null;
let mcpFullLeaseTimer: NodeJS.Timeout | null = null;
let mcpTransitionGeneration = 0;
let quitting = false;
let privateEnvironmentOwner: PrivateEnvironmentDesktopOwner<Session> | undefined;
let privateClockMcpPermission: PrivateClockMcpPermission<Session> | undefined;
let privateClockMcpHandler: PrivateClockBrokerHandler | undefined;
const hostedRoomEvaluationRunner = new HostedRoomInterpreterEvaluationRunner();
const privateEnvironmentLifecycle = new PrivateEnvironmentLifecycle<Session>({
  owner: () => privateEnvironmentOwner,
  beginQuit: () => { quitting = true; },
  resumeQuit: () => app.quit(),
  recordFailure: (code) => {
    if (desktopRuntime) appendStartupJournal(desktopRuntime.startupJournal, "host", code, desktopRuntime.secret);
  },
});
const desktopQuitCoordinator = new DesktopQuitCoordinator({
  beginQuit: () => { quitting = true; },
  resumeQuit: () => app.quit(),
  cleanups: [
    { run: async () => { await privateEnvironmentOwner?.close(); return true; },
      failureCode: "private_environment_quit_cleanup_unconfirmed" },
    { run: async () => !desktopRuntime || desktopRuntime.liveConnectionStore.closeAllConversations(),
      failureCode: "managed_conversation_quit_cleanup_unconfirmed" },
    { run: async () => hostedRoomEvaluationRunner.closeRetainedConversations(profileId =>
      desktopRuntime?.liveConnectionStore.keyForProfile(profileId) ?? null),
      failureCode: "hosted_room_interpreter_quit_cleanup_unconfirmed" },
  ],
  recordFailure: (code) => {
    if (desktopRuntime) appendStartupJournal(desktopRuntime.startupJournal, "host", code, desktopRuntime.secret);
  },
});
let pendingAuth0Callback: string | null = null;
let activeAuth0LoopbackCallback: Auth0LoopbackCallbackLease | null = null;
let activeAuth0ProfileCallback: Auth0LoopbackCallbackLease | null = null;
let auth0LoopbackGeneration = 0;
let pendingWorkstationGuidance:
  | Readonly<{ payload: Readonly<Record<string, unknown>>; expiresAt: number }>
  | null = null;

const registerDesktopProtocol = (): void => {
  // A private executable must not replace the installed application's OAuth handler.
  if (typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__) return;
  if (
    !shouldRegisterDesktopProtocol(
      app.commandLine.hasSwitch("user-data-dir"),
    )
  ) {
    return;
  }
  if (process.defaultApp && process.argv.length >= 2) {
    app.setAsDefaultProtocolClient("casimirbot", process.execPath, [
      path.resolve(process.argv[1]),
    ]);
    return;
  }
  app.setAsDefaultProtocolClient("casimirbot");
};

registerDesktopProtocol();
pendingAuth0Callback = extractDesktopAuth0Callback(process.argv);

const configuredUserDataPath = resolveDesktopUserDataOverride(
  app.commandLine.getSwitchValue("user-data-dir"),
);
const desktopProfile = resolveDesktopProfile({
  privateLocalMvp: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__,
  defaultUserDataPath: app.getPath("userData"),
  localAppDataPath: process.env.LOCALAPPDATA,
  overridePath: configuredUserDataPath,
});
if (desktopProfile.userDataPath !== app.getPath("userData")) {
  app.setPath("userData", desktopProfile.userDataPath);
}

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const resolveRepoRoot = (): string =>
  path.resolve(__dirname, "..", "..", "..");

const resolveDesktopRoot = (): string => path.resolve(__dirname, "..");

const resolveRuntimeRoot = (): string =>
  app.isPackaged
    ? path.join(process.resourcesPath, "runtime")
    : resolveRepoRoot();

const readTunnelArtifact = (
  runtimeRoot: string,
): { version: string; executableSha256: string; binaryPath: string } => {
  const source = app.isPackaged
    ? path.join(runtimeRoot, "runtime-manifest.json")
    : path.join(resolveDesktopRoot(), "tunnel-client.v1.json");
  const manifest = JSON.parse(readFileSync(source, "utf8")) as {
    version?: unknown;
    executableSha256?: unknown;
    tunnelClient?: { version?: unknown; executableSha256?: unknown };
  };
  const receipt = app.isPackaged ? manifest.tunnelClient : manifest;
  if (
    !receipt ||
    typeof receipt.version !== "string" ||
    typeof receipt.executableSha256 !== "string" ||
    !/^[a-f0-9]{64}$/u.test(receipt.executableSha256)
  ) {
    throw new Error("Desktop tunnel-client integrity receipt is invalid");
  }
  return {
    version: receipt.version,
    executableSha256: receipt.executableSha256,
    binaryPath: app.isPackaged
      ? path.join(runtimeRoot, "bin", "tunnel-client.exe")
      : path.join(
          resolveDesktopRoot(),
          "vendor",
          "tunnel-client",
          `v${receipt.version}`,
          "windows-amd64",
          "expanded",
          "tunnel-client.exe",
        ),
  };
};

const readCodexMarketplaceReceipt = (runtimeRoot: string): string | undefined => {
  if (!app.isPackaged) return undefined;
  try {
    const manifest = JSON.parse(
      readFileSync(path.join(runtimeRoot, "runtime-manifest.json"), "utf8"),
    ) as { codexMarketplaceTreeSha256?: unknown };
    return typeof manifest.codexMarketplaceTreeSha256 === "string"
      ? manifest.codexMarketplaceTreeSha256
      : undefined;
  } catch {
    return undefined;
  }
};

const resolveServerEntry = (runtimeRoot: string): string =>
  app.isPackaged
    ? path.join(app.getAppPath(), "dist", "service.mjs")
    : path.join(resolveDesktopRoot(), "dist", "service.mjs");

const sanitizeServiceLog = (value: string, secret: string): string =>
  value.replaceAll(secret, "[desktop-session-redacted]").slice(0, 2_000);

const createStartupJournal = (userDataPath: string): StartupJournal => {
  const logsRoot = path.join(userDataPath, "logs");
  mkdirSync(logsRoot, { recursive: true });
  const filePath = path.join(logsRoot, "desktop-service-startup.log");
  const opening = `[${new Date().toISOString()}] [desktop-host] starting service\n`;
  writeFileSync(filePath, opening, { encoding: "utf8", mode: 0o600 });
  return { filePath, bytesWritten: Buffer.byteLength(opening) };
};

const appendStartupJournal = (
  journal: StartupJournal,
  level: "stdout" | "stderr" | "host",
  value: string,
  secret: string,
): void => {
  if (journal.bytesWritten >= STARTUP_LOG_MAX_BYTES) return;
  const sanitized = sanitizeServiceLog(value, secret).trimEnd();
  if (!sanitized) return;
  const entry = `[${new Date().toISOString()}] [${level}] ${sanitized}\n`;
  const remaining = STARTUP_LOG_MAX_BYTES - journal.bytesWritten;
  const bounded = Buffer.from(entry).subarray(0, remaining);
  try {
    appendFileSync(journal.filePath, bounded);
    journal.bytesWritten += bounded.byteLength;
  } catch {
    // Diagnostics must not become a second startup failure.
    journal.bytesWritten = STARTUP_LOG_MAX_BYTES;
  }
};

const resolveReadyReceiptPath = (userDataPath: string): string =>
  path.join(userDataPath, "state", "desktop-service-ready.json");

const clearReadyReceipt = (receiptPath: string): void => {
  mkdirSync(path.dirname(receiptPath), { recursive: true });
  rmSync(receiptPath, { force: true });
};

const writeReadyReceipt = (
  receiptPath: string,
  runtime: DesktopRuntime,
): void => {
  const temporaryPath = `${receiptPath}.${process.pid}.tmp`;
  const receipt = {
    schema: DESKTOP_READY_RECEIPT_SCHEMA,
    ready: true,
    readyAt: new Date().toISOString(),
    origin: runtime.origin,
    serviceProcessId: runtime.child.pid ?? null,
  };
  writeFileSync(temporaryPath, `${JSON.stringify(receipt, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  renameSync(temporaryPath, receiptPath);
};

const waitForServiceReady = async (runtime: DesktopRuntime): Promise<void> => {
  const deadline = Date.now() + SERVICE_READY_TIMEOUT_MS;
  let lastStatus: number | null = null;
  while (Date.now() < deadline) {
    if (runtime.child.exitCode !== null) {
      throw new Error(
        `Casimir service exited before readiness (code=${runtime.child.exitCode})`,
      );
    }
    try {
      const response = await fetch(`${runtime.origin}/api/ready`, {
        cache: "no-store",
        headers: { [DESKTOP_SESSION_HEADER]: runtime.secret },
        signal: AbortSignal.timeout(SERVICE_READY_REQUEST_TIMEOUT_MS),
      });
      lastStatus = response.status;
      if (response.ok) return;
    } catch {
      // The loopback listener is still starting.
    }
    await delay(SERVICE_READY_POLL_MS);
  }
  const readiness = lastStatus === null
    ? "no readiness response was received"
    : `last readiness status was ${lastStatus}`;
  throw new Error(
    `Timed out waiting for the Casimir desktop service (${readiness})`,
  );
};

const resolveActiveDesktopAccount = async (
  runtime: DesktopRuntime,
  rendererSession: Session,
  signal?: AbortSignal,
): Promise<ActiveDesktopAccount> => {
  const response = await rendererSession.fetch(`${runtime.origin}/api/account/session`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
    signal,
    headers: { Accept: "application/json" },
  });
  const account = parseActiveDesktopAccount(
    await response.json().catch(() => null),
  );
  if (!response.ok || !account) {
    throw new Error("mcp_tunnel_active_account_session_required");
  }
  return account;
};

const renewTrustedFullHarnessLease = async (input: {
  runtime: DesktopRuntime;
  rendererSession: Session;
  previousTransitionRequestRef: string;
}): Promise<boolean> => {
  const response = await input.rendererSession.fetch(
    `${input.runtime.origin}/api/desktop/mcp-tunnel-transition/full-harness-trust/renew`,
    {
      method: "POST",
      cache: "no-store",
      credentials: "include",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Origin: input.runtime.origin,
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify({
        previous_transition_request_ref:
          input.previousTransitionRequestRef,
      }),
    },
  );
  const body = await response.json().catch(() => null) as
    | Record<string, unknown>
    | null;
  return response.ok && body?.ok === true && body.renewed === true;
};

const restoreReadOnlyMcpTunnel = async (
  controller: DesktopMcpTunnelController,
  accountSessionId: string,
): Promise<void> => {
  mcpTunnelRecoverySupervisor?.cancel("scope_transition");
  if (mcpFullLeaseTimer) clearTimeout(mcpFullLeaseTimer);
  mcpFullLeaseTimer = null;
  await restoreDesktopMcpTunnelReadOnly({ controller, accountSessionId });
};

const scheduleNativeMcpTunnelTransition = (input: {
  controller: DesktopMcpTunnelController;
  request: DesktopMcpTunnelTransitionBrokerRequest;
  onOutcome: (outcome: string) => void;
}): void => {
  const generation = ++mcpTransitionGeneration;
  // A stable scope router changes only the loopback upstream. No remote MCP
  // socket is replaced, so the accepted response can continue draining on its
  // already-selected upstream while the next request sees the new scope.
  const transitionDelayMs = input.controller.supportsStableScopeRouting()
    ? 0
    : DESKTOP_MCP_TRANSITION_RESPONSE_DRAIN_MS;
  const timer = setTimeout(() => {
    void (async () => {
      if (generation !== mcpTransitionGeneration) return;
      mcpTunnelRecoverySupervisor?.cancel("scope_transition");
      const execution = await executeDesktopMcpTunnelTransitionNow({
        controller: input.controller,
        accountSessionId: input.request.accountSessionId,
        targetScope: input.request.targetScope,
      });
      // Only typed outcome fields: never log account IDs, credentials or raw errors.
      const observed = input.controller.getState();
      input.onOutcome(JSON.stringify({
        execution,
        observed: { scope: observed.scope, status: observed.status,
          ready: observed.ready, failureCode: observed.failureCode },
      }));
      if (
        execution.requestedScopeReady &&
        input.request.targetScope === "full_helix_agent"
      ) {
          const remaining = Math.max(
            0,
            Date.parse(input.request.delegationExpiresAt) - Date.now(),
          );
          mcpFullLeaseTimer = setTimeout(() => {
            void (async () => {
              const runtime = desktopRuntime;
              const window = mainWindow;
              const renewed = runtime && window && !window.isDestroyed()
                ? await renewTrustedFullHarnessLease({
                    runtime,
                    rendererSession: window.webContents.session,
                    previousTransitionRequestRef:
                      input.request.transitionRequestRef,
                  }).catch(() => false)
                : false;
              // The renewal route receipt-chains a new request, delegation and
              // native acceptance. Its broker callback increments this
              // generation and schedules the next finite lease boundary.
              if (renewed || generation !== mcpTransitionGeneration) return;
              await restoreReadOnlyMcpTunnel(
                input.controller,
                input.request.accountSessionId,
              );
            })();
          }, remaining);
          mcpFullLeaseTimer.unref();
      }
    })();
  }, transitionDelayMs);
  timer.unref();
};

const startDesktopService = async (): Promise<DesktopRuntime> => {
  const runtimeRoot = resolveRuntimeRoot();
  const serverEntry = resolveServerEntry(runtimeRoot);
  if (!existsSync(serverEntry)) {
    throw new Error(
      `Missing desktop runtime at ${serverEntry}. Build the root server before launching the native host.`,
    );
  }

  const userDataPath = app.getPath("userData");
  const deviceIdentity = loadOrCreateDesktopDeviceIdentity({ userDataPath });
  const localDeveloperNativeKeys = developerKeyPair();
  const providerCredentialKeyring =
    loadOrCreateDesktopProviderCredentialKeyring({
      userDataPath,
      storage: safeStorage,
      configuredKey: process.env.HELIX_PROVIDER_CREDENTIAL_ENCRYPTION_KEY,
    });
  const liveConnectionStore = new LiveConnectionStore({
    userDataPath, storage: safeStorage, launcherKey: process.env.OPENAI_API_KEY,
  });
  const managedAiDeviceLinkClient = new ManagedAiDeviceLinkClient({
    userDataPath, storage: safeStorage,
    openExternal: url => shell.openExternal(url),
    // A packaged app always uses the fixed publisher. Local development can
    // target a loopback website fixture without changing customer builds.
    ...(app.isPackaged ? {} : {
      origin: /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/u.test(
        process.env.CASIMIR_MANAGED_AI_DEV_ORIGIN ?? "",
      ) ? process.env.CASIMIR_MANAGED_AI_DEV_ORIGIN : undefined,
    }),
  });
  const civilizationRoutesKeyStore = new CivilizationRoutesKeyStore({
    userDataPath, storage: safeStorage, launcherKey: process.env.GOOGLE_MAPS_ROUTES_API_KEY,
  });
  const civilizationMapsBrowserKeyStore = new CivilizationMapsBrowserKeyStore({ userDataPath, storage: safeStorage });
  let civilizationRoutesStartupKey: string | null = null;
  try { civilizationRoutesStartupKey = civilizationRoutesKeyStore.keyForService(); }
  catch { /* A corrupt or inaccessible vault must not prevent the rest of the app from starting. */ }
  const providerCredentialBroker =
    await startDesktopProviderCredentialBroker({
      keyring: providerCredentialKeyring,
      openAiApiKey: process.env.OPENAI_API_KEY,
      resolveOpenAiApiKey: async (requesterRef, approvedOwnerSessionId) => {
        // The server supplies a hash of its admitted session, never a profile chosen by the caller.
        // Recheck the native owner's current account on every new voice connection.
        if (!desktopRuntime || !mainWindow || mainWindow.isDestroyed() || quitting ||
            !isTrustedRendererUrl(mainWindow.webContents.getURL(), desktopRuntime.origin)) return null;
        try {
          const ownerWindow = mainWindow;
          const account = await resolveActiveDesktopAccount(desktopRuntime, mainWindow.webContents.session,
            AbortSignal.timeout(5000));
          const sessionHash = createHash("sha256").update(account.sessionId).digest("hex").slice(0, 20);
          if (requesterRef.startsWith("requester:responses-action:")) {
            const currentTunnel = mcpTunnelController?.getState();
            if (!currentTunnel?.ready || currentTunnel.scope !== "full_helix_agent") return null;
          }
          const admittedRequester = requesterRef === `requester:realtime:${sessionHash}` ||
            isApprovedResponsesActionRequester({ requesterRef,
              profileId: account.profileId, currentSessionId: account.sessionId,
              approvedOwnerSessionId });
          if (!admittedRequester || mainWindow !== ownerWindow || ownerWindow.isDestroyed() ||
              !isTrustedRendererUrl(ownerWindow.webContents.getURL(), desktopRuntime.origin)) return null;
          return liveConnectionStore.keyForProfile(account.profileId);
        } catch { return null; }
      },
    });
  const coordinationOrigin =
    process.env.HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN?.trim() ?? "";
  const friendsPartiesCoordinationBroker = coordinationOrigin
    ? await startDesktopFriendsPartiesCoordinationBroker({
        remoteOrigin: coordinationOrigin,
      }).catch(async (error) => {
        await providerCredentialBroker.close();
        throw error;
      })
    : null;
  const startupJournal = createStartupJournal(userDataPath);
  const helixAskDiagnosticJournal = createHelixAskDiagnosticJournal(
    path.join(path.dirname(startupJournal.filePath), "desktop-helix-ask-diagnostic.log"),
  );
  const readyReceiptPath = resolveReadyReceiptPath(userDataPath);
  const preferredPort = readPreferredDesktopPort(userDataPath);
  clearReadyReceipt(readyReceiptPath);
  const port = await reserveDesktopLoopbackPort(preferredPort ?? 1522);
  const origin = `http://127.0.0.1:${port}`;
  const secret = randomBytes(32).toString("base64url");
  const routesConfigSecret = randomBytes(32).toString("base64url");
  const mcpTransitionBroker = await startDesktopMcpTunnelTransitionBroker({
      onPrivateClockObserve: (request, signal) => {
        if (!privateClockMcpHandler) throw Error("private_clock_broker_unavailable");
        return privateClockMcpHandler(request, signal);
      },
      onPresent: async (request: DesktopWorkstationPresentRequest) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        if (!runtime || !window || window.isDestroyed()) {
          throw new Error("native_present_runtime_unavailable");
        }
        const account = await ensureDelegatedActiveDesktopAccount({
          origin: runtime.origin,
          delegatedAccountSessionId: request.accountSessionId,
          readActiveAccount: () => resolveActiveDesktopAccount(
            runtime,
            window.webContents.session,
          ),
          setCookie: (cookie) => window.webContents.session.cookies.set(cookie),
        });
        if (
          account.sessionId !== request.accountSessionId ||
          (request.targetId === "full-harness-trust" &&
            account.accountType !== "developer")
        ) throw new Error("native_present_developer_revalidation_failed");
        if (!window.isVisible()) window.show();
        if (window.isMinimized()) window.restore();
        window.focus();
        const guidance = Object.freeze({
          kind: "user_attention",
          panelId: request.panelId,
          ...(request.targetId ? { targetId: request.targetId } : {}),
          ...(request.controlId ? { controlId: request.controlId } : {}),
          label: request.controlId
            ? "Review the highlighted human-only control. CasimirBot will not activate it for you."
            : request.targetId === "account-session-sign-in"
              ? "Sign in to the local CasimirBot profile before linking agent access."
            : request.targetId === "auth0-account-link"
              ? "Link the verified OAuth account required before exact AI-task binding."
              : "Review and choose whether to trust this installed device for short Full Harness tunnel leases.",
          durationMs: 8000,
        });
        pendingWorkstationGuidance = Object.freeze({
          payload: guidance,
          expiresAt: Date.now() + 30_000,
        });
        const currentUrl = new URL(
          window.webContents.getURL() || `${runtime.origin}/desktop`,
        );
        appendStartupJournal(
          startupJournal,
          "host",
          `workstation guidance requested panel=${request.panelId} current_path=${currentUrl.pathname}`,
          secret,
        );
        if (currentUrl.pathname !== "/desktop") {
          const targetUrl = new URL(`${runtime.origin}/desktop`);
          targetUrl.searchParams.set("panels", request.panelId);
          targetUrl.searchParams.set("focus", request.panelId);
          targetUrl.searchParams.set(
            "native_presentation",
            "reasoning-binding",
          );
          await window.loadURL(targetUrl.toString());
          appendStartupJournal(
            startupJournal,
            "host",
            `workstation guidance loaded SPA panel=${request.panelId}`,
            secret,
          );
        }
        window.webContents.send(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL, guidance);
        if (process.env.HELIX_NATIVE_PRESENTATION_DIAGNOSTICS === "1") {
          void (async () => {
            await delay(10_000);
            if (window.isDestroyed()) return;
            const image = await window.webContents.capturePage();
            const capturePath = path.join(
              userDataPath,
              "logs",
              "native-presentation.png",
            );
            writeFileSync(capturePath, image.toPNG(), { mode: 0o600 });
            appendStartupJournal(
              startupJournal,
              "host",
              "workstation native presentation diagnostic captured",
              secret,
            );
          })().catch(() => undefined);
        }
        return {
          presentReceiptRef:
            `native_present_receipt:${randomBytes(18).toString("base64url")}`,
        };
      },
      onTransition: async (request) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const controller = mcpTunnelController;
        if (!runtime || !window || window.isDestroyed() || !controller) {
          throw new Error("native_transition_runtime_unavailable");
        }
        if (!controller.getState().configured) {
          throw new Error("native_transition_tunnel_unconfigured");
        }
        if (request.targetScope === "full_helix_agent") {
          const account = await ensureDelegatedActiveDesktopAccount({
            origin: runtime.origin,
            delegatedAccountSessionId: request.accountSessionId,
            readActiveAccount: () => resolveActiveDesktopAccount(
              runtime,
              window.webContents.session,
            ),
            setCookie: (cookie) => window.webContents.session.cookies.set(cookie),
          });
          if (
            account.sessionId !== request.accountSessionId ||
            account.accountType !== "developer"
          ) throw new Error("native_transition_developer_revalidation_failed");
        }
        scheduleNativeMcpTunnelTransition({ controller, request,
          onOutcome: (outcome) => appendStartupJournal(
            startupJournal, "host", `native tunnel transition outcome ${outcome}`, secret,
          ),
        });
        const stableScopeRouting = controller.supportsStableScopeRouting();
        return {
          nativeReceiptRef:
            `native_transition_receipt:${randomBytes(18).toString("base64url")}`,
          reconnectRequired: !stableScopeRouting,
          catalogRefreshRequired: !stableScopeRouting,
          stableScopeRouting,
        };
      },
    }).catch(async (error) => {
      await providerCredentialBroker.close();
      await friendsPartiesCoordinationBroker?.close();
      throw error;
    });
  let child: ChildProcessByStdio<null, Readable, Readable>;
  try {
    child = spawn(
      process.execPath,
      [`--max-old-space-size=${SERVICE_HEAP_LIMIT_MB}`, serverEntry],
      {
        cwd: runtimeRoot,
        env: {
          ...buildDesktopServiceEnvironment({
            processEnv: process.env,
            userDataPath: app.getPath("userData"),
            serviceOrigin: origin,
            providerCredentialBroker,
            mcpTransitionBroker,
            friendsPartiesCoordinationBroker,
            deviceId: deviceIdentity.deviceId,
          }),
        ELECTRON_RUN_AS_NODE: "1",
        NODE_ENV: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? "development" : "production",
        ...(typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? {
          CASIMIR_LOCAL_HOSTED_MVP: "1",
          CASIMIR_LOCAL_CANVAS_PATH: path.join(app.getPath("userData"), "state", "reference-canvas.json"),
        } : {}),
        FAST_BOOT: "0",
        HOST: "127.0.0.1",
        PORT: String(port),
        CASIMIR_DESKTOP_HOST: "1",
        // Keep each authenticated MCP discovery response below the tunnel's
        // practical transport budget without hiding any registered tools.
        HELIX_MCP_TOOL_LIST_PAGE_BYTES: "240000",
        // The registered native profile callback stays stable even when this
        // profile retains a different local-service origin for browser state.
        HELIX_ACCOUNT_AUTH0_REDIRECT_URI: "http://127.0.0.1:1522/api/auth/auth0/callback",
        CASIMIR_LOCAL_DEVELOPER_ACCESS_ENABLED: typeof __CASIMIR_LOCAL_DEVELOPER_ACCESS__ !== "undefined" && __CASIMIR_LOCAL_DEVELOPER_ACCESS__ ? "1" : "0",
        CASIMIR_LOCAL_DEVELOPER_NATIVE_PUBLIC_KEY: localDeveloperNativeKeys.publicKey,
        SUNPY_EXPORTER_BIN: app.isPackaged
          ? path.join(runtimeRoot, "bin", "solar-exporter", "solar-exporter.exe")
          : process.env.SUNPY_EXPORTER_BIN,
        CASIMIR_DESKTOP_SESSION_SECRET: secret,
        CASIMIR_CIVILIZATION_ROUTES_CONFIG_SECRET: routesConfigSecret,
        GOOGLE_MAPS_ROUTES_API_KEY: civilizationRoutesStartupKey ?? "",
        CASIMIR_SKIP_LOCAL_ENV_FILE: "1",
        SKIP_VITE_MIDDLEWARE: "1",
        SKIP_MODULE_INIT: "1",
        },
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      },
    );
  } catch (error) {
    await providerCredentialBroker.close();
    await friendsPartiesCoordinationBroker?.close();
    await mcpTransitionBroker.close();
    throw error;
  }

  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  child.stdout.on("data", (chunk: string) => {
    appendStartupJournal(startupJournal, "stdout", chunk, secret);
    helixAskDiagnosticJournal.append("stdout", chunk);
    writeProcessDiagnostic(
      process.stdout,
      `[desktop-service] ${sanitizeServiceLog(chunk, secret)}`,
    );
  });
  child.stderr.on("data", (chunk: string) => {
    appendStartupJournal(startupJournal, "stderr", chunk, secret);
    helixAskDiagnosticJournal.append("stderr", chunk);
    writeProcessDiagnostic(
      process.stderr,
      `[desktop-service] ${sanitizeServiceLog(chunk, secret)}`,
    );
  });

  const runtime = {
    startupJournal,
    child,
    origin,
    secret,
    routesConfigSecret,
    port,
    providerCredentialBroker,
    liveConnectionStore,
    managedAiDeviceLinkClient,
    localDeveloperNativeKeys,
    civilizationRoutesKeyStore,
    civilizationMapsBrowserKeyStore,
    friendsPartiesCoordinationBroker,
    mcpTransitionBroker,
  } satisfies DesktopRuntime;

  try {
    await waitForServiceReady(runtime);
    writeReadyReceipt(readyReceiptPath, runtime);
    try { rememberHealthyDesktopPort(userDataPath, port); }
    catch {
      // Address continuity is optional; it must not stop a healthy keyed service.
      appendStartupJournal(startupJournal, "host", "loopback address preference could not be saved", secret);
    }
    appendStartupJournal(
      startupJournal,
      "host",
      "service reached full API readiness",
      secret,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    appendStartupJournal(startupJournal, "host", message, secret);
    if (child.exitCode === null) {
      const childExited = new Promise<void>((resolve) =>
        child.once("exit", () => resolve()),
      );
      child.kill();
      await Promise.race([childExited, delay(5_000)]);
    }
    await providerCredentialBroker.close();
    await friendsPartiesCoordinationBroker?.close();
    await mcpTransitionBroker.close();
    throw new Error(`${message}. Startup log: ${startupJournal.filePath}`);
  }

  child.once("exit", (code, signal) => {
    if (quitting) return;
    dialog.showErrorBox(
      "CasimirBot service stopped",
      `The local service exited unexpectedly (code=${code ?? "none"}, signal=${signal ?? "none"}).`,
    );
    app.quit();
  });
  return runtime;
};

const installSessionHeaderInjection = (runtime: DesktopRuntime, targetSession: Session = session.defaultSession): void => {
  const target = new URL(runtime.origin);
  targetSession.webRequest.onBeforeSendHeaders(
    {
      urls: ["http://127.0.0.1/*", "ws://127.0.0.1/*"],
    },
    (details, callback) => {
      const requestUrl = new URL(details.url);
      if (
        requestUrl.hostname === target.hostname &&
        requestUrl.port === target.port
      ) {
        details.requestHeaders[DESKTOP_SESSION_HEADER] = runtime.secret;
      }
      callback({ requestHeaders: details.requestHeaders });
    },
  );
};

const isTrustedRendererUrl = (value: string, origin: string): boolean => {
  try {
    return new URL(value).origin === origin;
  } catch {
    return false;
  }
};

const publishAuth0AccountLinkCompletion = (
  completion: Readonly<{
    ok: boolean;
    error?: string;
  }>,
): void => {
  const state = Object.freeze({
    schema: DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_SCHEMA,
    ok: completion.ok,
    ...(completion.error ? { error: completion.error } : {}),
    bearer_included: false as const,
    subject_included: false as const,
  });
  for (const window of BrowserWindow.getAllWindows()) {
    if (isTrustedRendererUrl(window.webContents.getURL(), desktopRuntime?.origin ?? "")) {
      window.webContents.send(
        DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_CHANNEL,
        state,
      );
    }
  }
};

const publishAuth0StepUpCompletion = (
  completion: Readonly<{
    ok: boolean;
    error?: string;
    receiptRef?: string;
    purpose?: HelixStepUpPurpose;
    targetRef?: string | null;
    expiresAt?: string;
    operationApplied?: boolean;
  }>,
): void => {
  const candidate = {
    schema: "helix.auth0_step_up_completion.v1",
    ok: completion.ok,
    ...(completion.error ? { error: completion.error } : {}),
    ...(completion.receiptRef ? { receipt_ref: completion.receiptRef } : {}),
    ...(completion.purpose ? { purpose: completion.purpose } : {}),
    ...(completion.targetRef !== undefined
      ? { target_ref: completion.targetRef }
      : {}),
    ...(completion.expiresAt ? { expires_at: completion.expiresAt } : {}),
    ...(completion.operationApplied !== undefined
      ? { operation_applied: completion.operationApplied }
      : {}),
    usable_receipt_included: false,
    identity_token_included: false,
    access_token_included: false,
    factor_detail_included: false,
  };
  const parsed = helixStepUpCompletionProjectionSchema.safeParse(candidate);
  if (!parsed.success) return;
  for (const window of BrowserWindow.getAllWindows()) {
    if (isTrustedRendererUrl(window.webContents.getURL(), desktopRuntime?.origin ?? "")) {
      window.webContents.send(DESKTOP_AUTH0_STEP_UP_COMPLETION_CHANNEL, parsed.data);
    }
  }
};

const stepUpOperationPath = (
  purpose: HelixStepUpPurpose,
  targetRef: string | null | undefined,
): string | null => {
  switch (purpose) {
    case "device_register":
      return DESKTOP_AUTH0_STEP_UP_DEVICE_REGISTER_PATH;
    case "device_recover":
      return DESKTOP_AUTH0_STEP_UP_DEVICE_RECOVER_PATH;
    case "device_revoke":
      return DESKTOP_AUTH0_STEP_UP_DEVICE_REVOKE_PATH;
    case "session_revoke":
      return DESKTOP_AUTH0_STEP_UP_SESSION_REVOKE_PATH;
    case "payment_change":
      return targetRef === HELIX_BILLING_PORTAL_TARGET
        ? HELIX_BILLING_PORTAL_OPERATION_PATH
        : HELIX_BILLING_CHECKOUT_OPERATION_PATH;
    default:
      return null;
  }
};

const tryCompleteDesktopAuth0StepUp = async (
  runtime: DesktopRuntime,
  callbackUrl: string,
): Promise<"handled" | "not_step_up"> => {
  let response: Response;
  try {
    response = await fetch(
      `${runtime.origin}${DESKTOP_AUTH0_STEP_UP_CALLBACK_PATH}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          [DESKTOP_SESSION_HEADER]: runtime.secret,
        },
        body: JSON.stringify({ callback_url: callbackUrl }),
        signal: AbortSignal.timeout(20_000),
      },
    );
  } catch {
    publishAuth0StepUpCompletion({ ok: false, error: "step_up_failed" });
    return "handled";
  }
  const body = (await response.json().catch(() => null)) as
    | Record<string, unknown>
    | null;
  if (!response.ok && body?.error === "step_up_intent_not_found") {
    return "not_step_up";
  }
  const purpose = helixStepUpPurposeSchema.safeParse(body?.purpose);
  const receiptToken = body?.token;
  const receiptRef = body?.receipt_ref;
  const expiresAt = body?.expires_at;
  const targetRef = typeof body?.target_ref === "string"
    ? body.target_ref
    : body?.target_ref === null
      ? null
      : undefined;
  if (
    !response.ok ||
    body?.ok !== true ||
    !purpose.success ||
    typeof receiptToken !== "string" ||
    !/^stepup_[A-Za-z0-9_-]{43}$/u.test(receiptToken) ||
    typeof receiptRef !== "string" ||
    typeof expiresAt !== "string"
  ) {
    const error = typeof body?.error === "string" &&
      /^[a-z][a-z0-9_]{0,79}$/u.test(body.error)
      ? body.error
      : "step_up_failed";
    publishAuth0StepUpCompletion({ ok: false, error });
    return "handled";
  }
  const operationPath = stepUpOperationPath(purpose.data, targetRef);
  if (!operationPath) {
    publishAuth0StepUpCompletion({ ok: false, error: "purpose_not_active" });
    return "handled";
  }
  try {
    const operationResponse = await fetch(`${runtime.origin}${operationPath}`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [DESKTOP_SESSION_HEADER]: runtime.secret,
      },
      body: JSON.stringify({ receipt_token: receiptToken }),
      signal: AbortSignal.timeout(15_000),
    });
    const operationBody = (await operationResponse.json().catch(() => null)) as
      | Record<string, unknown>
      | null;
    if (!operationResponse.ok || operationBody?.ok !== true) {
      const error = typeof operationBody?.error === "string" &&
        /^[a-z][a-z0-9_]{0,79}$/u.test(operationBody.error)
        ? operationBody.error
        : "step_up_operation_failed";
      publishAuth0StepUpCompletion({ ok: false, error });
      return "handled";
    }
    if (purpose.data === "payment_change") {
      const hosted = targetRef === HELIX_BILLING_PORTAL_TARGET
        ? helixBillingPortalOperationSchema.safeParse(operationBody)
        : helixBillingCheckoutOperationSchema.safeParse(operationBody);
      if (!hosted.success) {
        publishAuth0StepUpCompletion({ ok: false, error: "invalid_billing_hosted_response" });
        return "handled";
      }
      await shell.openExternal(hosted.data.hosted_url);
    }
    publishAuth0StepUpCompletion({
      ok: true,
      receiptRef,
      purpose: purpose.data,
      targetRef,
      expiresAt,
      operationApplied: true,
    });
  } catch {
    publishAuth0StepUpCompletion({
      ok: false,
      error: "step_up_operation_failed",
    });
  } finally {
    // The usable receipt token is deliberately not retained after the exact
    // SPB-3 operation attempt.
  }
  return "handled";
};

const completeDesktopAuth0Callback = async (
  runtime: DesktopRuntime,
  callbackUrl: string,
): Promise<void> => {
  // Fixed lifecycle markers only: never journal callback URLs, codes or state.
  appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "received");
  try {
    const stepUp = await tryCompleteDesktopAuth0StepUp(runtime, callbackUrl);
    if (stepUp === "handled") {
      appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "step_up_handled");
      return;
    }
    const response = await fetch(
      `${runtime.origin}${DESKTOP_AUTH0_ACCOUNT_LINK_CALLBACK_PATH}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          [DESKTOP_SESSION_HEADER]: runtime.secret,
        },
        body: JSON.stringify({ callback_url: callbackUrl }),
        signal: AbortSignal.timeout(20_000),
      },
    );
    const body = (await response.json().catch(() => null)) as
      | Record<string, unknown>
      | null;
    if (!response.ok || body?.ok !== true) {
      appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "rejected");
      const error =
        typeof body?.error === "string" &&
        /^[a-z][a-z0-9_]{0,63}$/u.test(body.error)
          ? body.error
          : "account_link_failed";
      publishAuth0AccountLinkCompletion({ ok: false, error });
      return;
    }
    publishAuth0AccountLinkCompletion({ ok: true });
    appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "completion_published");
  } catch {
    appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "transport_failed");
    publishAuth0AccountLinkCompletion({
      ok: false,
      error: "account_link_failed",
    });
  } finally {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  }
};

const armDesktopAuth0LoopbackCallback = async (
  runtime: DesktopRuntime,
  authorizationUrl: string,
): Promise<void> => {
  const expectedState = new URL(authorizationUrl).searchParams.get("state") ?? "";
  const generation = ++auth0LoopbackGeneration;
  await activeAuth0LoopbackCallback?.close();
  activeAuth0LoopbackCallback = null;
  const lease = await startAuth0LoopbackCallback({
    expectedState,
    onCallback: (callbackUrl) => completeDesktopAuth0Callback(runtime, callbackUrl),
  });
  if (generation !== auth0LoopbackGeneration || quitting) {
    await lease.close();
    throw new Error("desktop_auth0_callback_cancelled");
  }
  activeAuth0LoopbackCallback = lease;
};

const closeDesktopAuth0LoopbackCallback = async (): Promise<void> => {
  ++auth0LoopbackGeneration;
  const lease = activeAuth0LoopbackCallback;
  activeAuth0LoopbackCallback = null;
  await lease?.close();
};

const registerDesktopIpc = (
  runtime: DesktopRuntime,
  codexIntegration: Awaited<ReturnType<typeof inspectCodexPluginIntegration>>,
  tunnelController: DesktopMcpTunnelController,
): void => {
  const privateUserData = app.getPath("userData");
  const privateApp = createPrivateEnvironmentAppOwner<Session>({
    userDataPath: privateUserData,
    deviceId: loadOrCreateDesktopDeviceIdentity({ userDataPath: privateUserData }).deviceId,
    installExecutable: process.execPath,
    homeEnabled: () => !quitting && process.env.HELIX_PRIVATE_ENVIRONMENT_HOME === "1",
    runtimeEnabled: () => !quitting && process.env.HELIX_PRIVATE_CLOCK_RUNTIME === "1",
    // Native-only startup setting; never inherited by the service or renderer.
    runtimeDirectory: process.env.HELIX_PRIVATE_CLOCK_RUNTIME_ROOT,
    accessForSession: (rendererSession) => ({
        featureEnabled: () => !quitting && process.env.HELIX_PRIVATE_ENVIRONMENT_HOME === "1",
        readRemovalAccount: () => resolveActiveDesktopAccount(runtime, rendererSession, AbortSignal.timeout(5000)),
        confirmRemoval: async selection => {
          if (quitting || !mainWindow || mainWindow.isDestroyed() || mainWindow.webContents.session !== rendererSession ||
              !isTrustedRendererUrl(mainWindow.webContents.getURL(), runtime.origin)) return false;
          const answer = await dialog.showMessageBox(mainWindow, { type: "question", title: "Remove local package?",
            message: `Remove System Clock ${selection.version}?`,
            detail: "This stops the clock and removes its reviewed local code. Your saved observations and personal data are kept. Changed or locked files are retained without execution access.",
            buttons: ["Cancel", "Remove package"], defaultId: 0, cancelId: 0, noLink: true });
          return answer.response === 1;
        },
        readAccount: () => readPrivateEnvironmentAccount({ origin: runtime.origin,
          fetch: (url, options) => rendererSession.fetch(url, options) }),
        readPolicy: () => readPrivateEnvironmentPolicy({ origin: runtime.origin, kind: "install",
          fetch: (url, options) => rendererSession.fetch(url, options) }),
        readRuntimePolicy: () => readPrivateEnvironmentPolicy({ origin: runtime.origin, kind: "runtime",
          fetch: (url, options) => rendererSession.fetch(url, options) }),
        selectArchive: async () => {
          const selected = await dialog.showOpenDialog({ title: "Install the reviewed private clock package",
            message: "Select the reviewed clock.tgz archive. Installation does not grant runtime or program access.",
            filters: [{ name: "Reviewed private package", extensions: ["tgz"] }],
            properties: ["openFile", "dontAddToRecent"] });
          return !selected.canceled && selected.filePaths.length === 1 ? selected.filePaths[0] : null;
        },
    }),
  });
  const privateEnvironment = privateEnvironmentOwner = privateApp.owner;
  const clockPermission = privateClockMcpPermission = new PrivateClockMcpPermission<Session>({
    userDataPath: privateUserData,
    deviceId: loadOrCreateDesktopDeviceIdentity({ userDataPath: privateUserData }).deviceId,
    enabled: privateApp.runtimeAdmitted,
    transportReady: () => {
      const state = tunnelController.getState();
      return state.ready && state.scope === "full_helix_agent";
    },
    identity: async () => {
      const window = mainWindow;
      if (!window || window.isDestroyed() || !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
        throw Error("private_clock_permission_session_unavailable");
      const currentSession = window.webContents.session;
      const account = await readPrivateEnvironmentAccount({ origin: runtime.origin,
        fetch: (url, options) => currentSession.fetch(url, options) });
      if (window !== mainWindow || window.isDestroyed() || currentSession !== window.webContents.session ||
          !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) throw Error("private_clock_permission_session_changed");
      return { session: currentSession, account };
    },
    inspectInstallation: currentSession => privateEnvironment.inspect(currentSession),
  });
  privateClockMcpHandler = createPrivateClockBrokerHandler({ owner: privateEnvironment,
    authorize: request => clockPermission.authorize(request) });
  const assertTrustedRenderer = (value: string): void => {
    if (!isTrustedRendererUrl(value, runtime.origin)) {
      throw new Error("Untrusted renderer requested a desktop capability");
    }
  };
  const localDeveloperDevice = loadOrCreateDesktopDeviceIdentity({ userDataPath: privateUserData });
  const developerOwnerWindow = () => {
    const owner = mainWindow;
    if (!owner || owner.isDestroyed() || quitting || !isTrustedRendererUrl(owner.webContents.getURL(), runtime.origin))
      throw Error("developer_owner_window_unavailable");
    return owner;
  };
  const localDeveloperController = new LocalDeveloperAccessController({
    enabled: typeof __CASIMIR_LOCAL_DEVELOPER_ACCESS__ !== "undefined" && __CASIMIR_LOCAL_DEVELOPER_ACCESS__,
    vault: new LocalDeveloperAccess({ userDataPath: privateUserData, deviceId: localDeveloperDevice.deviceId, storage: safeStorage }),
    deviceId: localDeveloperDevice.deviceId, nativePrivateKey: runtime.localDeveloperNativeKeys.privateKey,
    readAccount: async () => {
      const owner = developerOwnerWindow();
      const response = await owner.webContents.session.fetch(`${runtime.origin}/api/account/session`, {
        cache: "no-store", credentials: "include", signal: AbortSignal.timeout(5000) });
      if (!response.ok && response.status !== 401 && response.status !== 403)
        throw Error("developer_account_unavailable");
      const payload = await response.json();
      const account = parseActiveDesktopAccount(payload);
      if (owner !== developerOwnerWindow()) throw Error("developer_owner_window_unavailable");
      if (!response.ok || !account || payload?.session?.profile?.auth_mode === "guest")
        throw Error("developer_account_required");
      return account;
    },
    confirm: async (title, detail) => {
      const owner = developerOwnerWindow();
      const result = await dialog.showMessageBox(owner, { type: "warning", title, message: title, detail,
        buttons: ["Cancel", "Approve local developer operation"], defaultId: 0, cancelId: 0, noLink: true });
      return result.response === 1 && owner === developerOwnerWindow();
    },
    readDocument: async () => {
      const owner = developerOwnerWindow();
      const result = await dialog.showOpenDialog(owner, { title: "Select developer request or signed USB bundle",
        filters: [{ name: "Developer USB document", extensions: ["json"] }], properties: ["openFile", "dontAddToRecent"] });
      if (owner !== developerOwnerWindow()) throw Error("developer_owner_changed");
      return !result.canceled && result.filePaths.length === 1 ? readDeveloperUsbDocument(result.filePaths[0]) : null;
    },
    saveDocument: async (kind, document) => {
      const owner = developerOwnerWindow();
      const base = existsSync("D:\\") ? "D:\\" : app.getPath("documents");
      const result = await dialog.showSaveDialog(owner, { title: "Save public developer document to USB",
        defaultPath: path.join(base, `casimir-dev-${kind}-${randomUUID()}.json`),
        filters: [{ name: "Developer USB document", extensions: ["json"] }], properties: ["dontAddToRecent"] });
      if (owner !== developerOwnerWindow()) throw Error("developer_owner_changed");
      if (result.canceled || !result.filePath) return false;
      writeDeveloperUsbDocument(result.filePath, document); return true;
    },
    ensureOwnGrantDestination: async () => {
      if (!existsSync("D:\\")) throw Error("developer_usb_unavailable");
    },
    saveOwnGrant: async (document) => {
      if (!existsSync("D:\\")) throw Error("developer_usb_unavailable");
      // The signed bundle has no private key. Use a fresh filename and the
      // file writer's exclusive-create rule; never replace an earlier grant.
      writeDeveloperUsbDocument(path.join("D:\\", `casimir-dev-grant-${randomUUID()}.json`), document);
      return true;
    },
    publish: async (proof, account) => {
      const response = await fetch(`${runtime.origin}/api/account/local-developer/native-lease`, {
        method: "POST", signal: AbortSignal.timeout(5000), headers: { "Content-Type": "application/json",
          [DESKTOP_SESSION_HEADER]: runtime.secret, Cookie: `helix_session=${account.sessionId}` }, body: JSON.stringify(proof) });
      if (!response.ok) throw Error("developer_lease_denied");
    },
  });
  // The server lease lasts 30 seconds. Retry within five seconds after a
  // transient read/publish failure; the controller serializes overlapping calls.
  const developerRefresh = setInterval(() => { void localDeveloperController.refresh().catch(() => {}); }, 5000);
  developerRefresh.unref();
  app.once("before-quit", () => clearInterval(developerRefresh));
  ipcMain.handle(DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL, async (event, action: unknown, argument?: unknown, ...extra: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (extra.length || event.sender.id !== developerOwnerWindow().webContents.id)
      return { phase: "unavailable", detail: "Use the main harness window." };
    return localDeveloperController.invoke(action, argument);
  });
  ipcMain.handle(DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length || !mainWindow || event.sender !== mainWindow.webContents || quitting)
      return { status: "unavailable" as const };
    const owner = mainWindow;
    const ownerSession = owner.webContents.session;
    const tunnel = tunnelController.getState();
    if (!tunnel.ready || tunnel.scope !== "full_helix_agent")
      return { status: "not_ready" as const };
    try {
      const account = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      const developer = await localDeveloperController.invoke("inspect");
      if (developer.phase !== "active" || owner !== mainWindow ||
          owner.isDestroyed() || ownerSession !== owner.webContents.session)
        return { status: "not_ready" as const };
      const answer = await dialog.showMessageBox(owner, {
        type: "question", title: "Allow one Responses Actor shadow choice?",
        message: "Allow one own-key AI suggestion for Minecraft?",
        detail: `Model: ${RESPONSES_ACTION_PILOT_MODEL}. One short, bounded Responses API request may be billed to your saved OpenAI key if the exact task presents a current, verified candidate menu within two minutes. This approval does not start Minecraft, move the player, pair a task, or authorize another model call.`,
        buttons: ["Cancel", "Allow one suggestion"], defaultId: 0,
        cancelId: 0, noLink: true,
      });
      if (answer.response !== 1) return { status: "cancelled" as const };
      const current = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      const currentTunnel = tunnelController.getState();
      if (owner !== mainWindow || owner.isDestroyed() ||
          ownerSession !== owner.webContents.session ||
          current.sessionId !== account.sessionId ||
          current.profileId !== account.profileId ||
          !currentTunnel.ready || currentTunnel.scope !== "full_helix_agent" ||
          (await localDeveloperController.invoke("inspect")).phase !== "active")
        return { status: "not_ready" as const };
      const requesterRef = responsesActionRequesterForProfile(account.profileId);
      return runtime.providerCredentialBroker.authorizeResponsesActionChoiceOnce({
        requesterRef, ownerSessionId: account.sessionId,
        model: RESPONSES_ACTION_PILOT_MODEL, lifetimeMs: 120_000,
      }) ? { status: "approved" as const } : { status: "unavailable" as const };
    } catch { return { status: "not_ready" as const }; }
  });
  const liveConnectionIpc = createDesktopHostedRoomConnection({
    origin: runtime.origin, desktopSecret: runtime.secret,
    mainWindow: () => mainWindow, isQuitting: () => quitting,
    trustedUrl: url => isTrustedRendererUrl(url, runtime.origin),
    readAccount: rendererSession => resolveActiveDesktopAccount(runtime,
      rendererSession, AbortSignal.timeout(5000)),
    store: runtime.liveConnectionStore, runner: hostedRoomEvaluationRunner,
  });
  ipcMain.handle(DESKTOP_LIVE_CONNECTION_CHANNEL, (event, request: unknown, ...extra: unknown[]) =>
    extra.length ? { ok: false, code: "request_rejected" } : liveConnectionIpc(event, request));
  const assertDeveloperAccount = async (
    rendererSession: Session,
    failureCode = "realtime_texture_pack_developer_account_required",
    signal?: AbortSignal,
  ): Promise<void> => {
    const response = await rendererSession.fetch(`${runtime.origin}/api/account/session`, {
      method: "GET",
      signal,
      cache: "no-store",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    const payload = await response.json().catch(() => null) as
      | { account_policy?: { account_type?: unknown }; session?: { account_policy?: { account_type?: unknown } } }
      | null;
    const accountType = payload?.account_policy?.account_type ??
      payload?.session?.account_policy?.account_type;
    if (!response.ok || accountType !== "developer") {
      throw new Error(failureCode);
    }
  };
  const applyCivilizationRoutesKey = async (key: string | null): Promise<boolean> => {
    try {
      const result = await fetch(`${runtime.origin}/api/civilization/geospatial/local-credential/routes-key`, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(5_000),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          [DESKTOP_SESSION_HEADER]: runtime.secret,
          "X-Casimir-Routes-Config": runtime.routesConfigSecret,
        },
        body: JSON.stringify({ key }),
      });
      await result.body?.cancel();
      return result.ok;
    } catch {
      return false;
    }
  };
  ipcMain.handle(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) return { ok: false, code: "invalid_request" };
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try { return { ok: true, ...runtime.civilizationMapsBrowserKeyStore.read() }; }
    catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL, async (event, action: unknown, ...extra: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (extra.length || !mainWindow || event.sender !== mainWindow.webContents || quitting ||
        !["state", "approve", "stop"].includes(String(action)))
      return { status: "unavailable" as const };
    const owner = mainWindow;
    const ownerSession = owner.webContents.session;
    try {
      const account = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      const requesterRef = responsesActionRequesterForProfile(account.profileId);
      if (action === "state") {
        const state = runtime.providerCredentialBroker.responsesActionSessionState(requesterRef);
        return { status: state.active ? "active" as const : "inactive" as const, ...state };
      }
      if (action === "stop") {
        runtime.providerCredentialBroker.revokeResponsesActionSession(requesterRef);
        return { status: "stopped" as const, remainingCalls: 0, maxCalls: 0,
          expiresAt: null };
      }
      const tunnel = tunnelController.getState();
      const developer = await localDeveloperController.invoke("inspect");
      if (!tunnel.ready || tunnel.scope !== "full_helix_agent" ||
          developer.phase !== "active") return { status: "not_ready" as const };
      const answer = await dialog.showMessageBox(owner, {
        type: "question", title: "Allow a bounded Responses development session?",
        message: "Allow repeated own-key Minecraft AI suggestions?",
        detail: `Model: ${RESPONSES_ACTION_PILOT_MODEL}. Up to 5,000 short Responses API calls over eight hours may be billed to your saved OpenAI key. The remaining count and Stop control are shown in the EXE. This does not pair a task or authorize game actions. AI calls still require current account, Full Harness and exact-task/run checks; Minecraft movement additionally requires its separate permission. Closing the EXE ends this allowance.`,
        buttons: ["Cancel", "Allow session"], defaultId: 0,
        cancelId: 0, noLink: true,
      });
      if (answer.response !== 1) return { status: "cancelled" as const };
      const current = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      const currentTunnel = tunnelController.getState();
      if (owner !== mainWindow || owner.isDestroyed() ||
          ownerSession !== owner.webContents.session ||
          current.sessionId !== account.sessionId ||
          current.profileId !== account.profileId ||
          !currentTunnel.ready || currentTunnel.scope !== "full_helix_agent" ||
          (await localDeveloperController.invoke("inspect")).phase !== "active")
        return { status: "not_ready" as const };
      const approved = runtime.providerCredentialBroker.authorizeResponsesActionSession({
        requesterRef, ownerSessionId: account.sessionId,
        model: RESPONSES_ACTION_PILOT_MODEL,
        lifetimeMs: 8 * 60 * 60_000, maxCalls: 5_000,
      });
      return approved
        ? { status: "approved" as const,
            ...runtime.providerCredentialBroker.responsesActionSessionState(requesterRef) }
        : { status: "unavailable" as const };
    } catch { return { status: "not_ready" as const }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL, async (event, key: unknown, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length || !validCivilizationMapsBrowserKey(typeof key === "string" ? key.trim() : key)) {
      return { ok: false, code: "invalid_key_format" };
    }
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try {
      runtime.civilizationMapsBrowserKeyStore.save(key);
      return { ok: true, configured: true };
    } catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) return { ok: false, code: "invalid_request" };
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try {
      runtime.civilizationMapsBrowserKeyStore.clear();
      return { ok: true, configured: false };
    } catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) return { ok: false, code: "invalid_request" };
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try { return { ok: true, state: runtime.civilizationRoutesKeyStore.inspect() }; }
    catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL, async (event, key: unknown, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length || !validCivilizationRoutesKey(typeof key === "string" ? key.trim() : key)) {
      return { ok: false, code: "invalid_key_format" };
    }
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try {
      const state = runtime.civilizationRoutesKeyStore.save(key);
      const active = await applyCivilizationRoutesKey(runtime.civilizationRoutesKeyStore.keyForService());
      return { ok: true, state, active };
    } catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) return { ok: false, code: "invalid_request" };
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    try {
      const state = runtime.civilizationRoutesKeyStore.clear();
      const active = await applyCivilizationRoutesKey(null);
      return { ok: true, state, active };
    } catch { return { ok: false, code: "storage_unavailable" }; }
  });
  const publishUpdateState = (state: DesktopUpdateState): void => {
    for (const window of BrowserWindow.getAllWindows()) {
      if (isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) {
        window.webContents.send(DESKTOP_UPDATE_STATE_CHANNEL, state);
      }
    }
  };
  const updater = new DesktopUpdateController(app.isPackaged, publishUpdateState);
  updater.initialize();
  const privateDevUpdateContext = resolvePrivateDevUpdateContext(
    process.execPath, app.isPackaged && __CASIMIR_PRIVATE_LOCAL_MVP__,
  );
  let privateDevHandoffStarting = false;
  const runtimeCapabilities: RuntimeCapabilities = Object.freeze({
    nativeBinaryUpdate: updater.getState().phase !== "unavailable",
    localServiceControl: true,
    localWorkspaceAccess: false,
    codexMcpRegistration: codexIntegration.state.status === "ready",
    secureCredentialVault:
      runtime.providerCredentialBroker.activeKeyId.startsWith("native:"),
    deviceAgentControl: false,
  });

  const publishTexturePackState = (state: unknown): void => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(DESKTOP_TEXTURE_PACK_STATE_CHANNEL, state);
    }
  };
  texturePackOverlayController = new RealtimeTexturePackOverlayController({
    getDisplayBounds: () => screen.getPrimaryDisplay().bounds,
    publishState: publishTexturePackState,
    createWindow: () => new BrowserWindow({
      show: false,
      frame: false,
      transparent: false,
      backgroundColor: "#000000",
      focusable: false,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      hasShadow: false,
      webPreferences: {
        preload: path.join(__dirname, "realtime-texture-pack-overlay-preload.cjs"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        webviewTag: false,
        plugins: false,
        safeDialogs: true,
        spellcheck: false,
        navigateOnDragDrop: false,
      },
    }) as unknown as TexturePackOverlayWindow,
  });

  let hudIdentity: HelixEnvironmentMissionNativeHudIdentity | null = null;
  let hudWindow: VerifiedMinecraftWindow | null = null;
  let hudWindowObservedAt = 0;
  let hudGeneration = 0;
  let hudPolling = false;
  let hudTimer: NodeJS.Timeout | null = null;
  const hudProbeSha256 = (() => {
    if (!app.isPackaged) return undefined;
    try {
      const manifest = JSON.parse(readFileSync(path.join(resolveRuntimeRoot(),
        "runtime-manifest.json"), "utf8")) as {
        minecraftHudForegroundProbe?: { path?: unknown; sha256?: unknown };
      };
      return manifest.minecraftHudForegroundProbe?.path ===
        "scripts/helix-minecraft-hud-foreground.ps1" &&
        typeof manifest.minecraftHudForegroundProbe.sha256 === "string" &&
        /^[a-f0-9]{64}$/u.test(manifest.minecraftHudForegroundProbe.sha256)
        ? manifest.minecraftHudForegroundProbe.sha256 : null;
    } catch { return null; }
  })();
  environmentMissionHudController = new EnvironmentMissionHudController({
    readCurrentIdentity: () => hudIdentity,
    readVerifiedMinecraftWindow: () =>
      Date.now() - hudWindowObservedAt <= 1_500 ? hudWindow : null,
    createWindow: () => new BrowserWindow({
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: "#00000000",
      focusable: false,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      hasShadow: false,
      webPreferences: {
        preload: path.join(__dirname, "environment-mission-hud-preload.cjs"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        webviewTag: false,
        plugins: false,
        safeDialogs: true,
        spellcheck: false,
        navigateOnDragDrop: false,
      },
    }) as unknown as EnvironmentMissionHudWindow,
  });
  const stopHud = () => {
    hudGeneration += 1;
    if (hudTimer) clearInterval(hudTimer);
    hudTimer = null;
    hudIdentity = null;
    hudWindow = null;
    hudWindowObservedAt = 0;
    environmentMissionHudController?.stop();
  };
  stopEnvironmentMissionHud = stopHud;
  ipcMain.handle(DESKTOP_ENVIRONMENT_MISSION_HUD_STOP_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("environment_mission_hud_sender_untrusted");
    stopHud();
    return { status: "stopped" };
  });
  ipcMain.handle(DESKTOP_ENVIRONMENT_MISSION_HUD_SHOW_CHANNEL,
    async (event, selectionCandidate: unknown) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (!mainWindow || event.sender !== mainWindow.webContents)
        throw new Error("environment_mission_hud_sender_untrusted");
      const parsed = ownerMissionHudSelectionSchema.safeParse(selectionCandidate);
      if (!parsed.success) return { status: "unavailable" };
      stopHud();
      const generation = hudGeneration;
      const selection = parsed.data;
      const ownerSession = event.sender.session;
      const feed = new OwnerMissionHudFeed(selection, async cursor => {
        const url = new URL("/api/account/session/operator-activity/mission-overlay",
          runtime.origin);
        url.searchParams.set("room_id", selection.roomId);
        if (cursor) url.searchParams.set("cursor", cursor);
        const response = await ownerSession.fetch(url.toString(), {
          credentials: "include", signal: AbortSignal.timeout(2_500),
        });
        if (response.status !== 200) throw new Error("owner_mission_activity_unavailable");
        const body = await response.text();
        if (Buffer.byteLength(body, "utf8") > 128 * 1_024)
          throw new Error("owner_mission_activity_oversized");
        return JSON.parse(body) as unknown;
      });
      const pollHud = async (): Promise<boolean> => {
        if (hudPolling || generation !== hudGeneration) return false;
        hudPolling = true;
        try {
          const snapshot = await feed.refresh();
          if (generation !== hudGeneration) return false;
          if (!snapshot) {
            hudIdentity = null; hudWindow = null;
            environmentMissionHudController?.stop();
            return false;
          }
          const profile = inspectDesktopMinecraftRunProfile({
            userDataPath: app.getPath("userData"),
            ownerProfileId: snapshot.sessionIdentity.scope.profile_ref,
          });
          const player = readCurrentMinecraftPlayerStatus({
            playerGameDirectory: profile.playerGameDirectory,
            sessionIdentity: snapshot.sessionIdentity,
          });
          if (!player) {
            hudIdentity = null; hudWindow = null;
            environmentMissionHudController?.stop();
            return false;
          }
          const verified = app.isPackaged && !hudProbeSha256 ? null :
            await probeMinecraftForeground({
            runtimeRoot: resolveRuntimeRoot(), player,
            expectedScriptSha256: hudProbeSha256 ?? undefined,
            physicalToDip: bounds => screen.screenToDipRect(null, bounds),
          });
          if (generation !== hudGeneration) return false;
          // The native probe can take longer than one Fabric status interval.
          // Re-read after it so manual takeover or Emergency Stop during the
          // probe cannot leave a just-created HUD on screen.
          const latestPlayer = readCurrentMinecraftPlayerStatus({
            playerGameDirectory: profile.playerGameDirectory,
            sessionIdentity: snapshot.sessionIdentity,
          });
          const frame = verified && latestPlayer &&
            latestPlayer.clientProcessId === player.clientProcessId &&
            latestPlayer.clientProcessStartedAt === player.clientProcessStartedAt
            ? buildNativeMissionHudFrame({ snapshot, player: latestPlayer }) : null;
          if (!frame || !verified) {
            hudIdentity = null; hudWindow = null;
            environmentMissionHudController?.stop();
            return false;
          }
          hudWindow = verified;
          hudWindowObservedAt = Date.now();
          hudIdentity = frame;
          return await environmentMissionHudController?.display(frame) ?? false;
        } catch {
          if (generation === hudGeneration) {
            hudIdentity = null; hudWindow = null;
            environmentMissionHudController?.stop();
          }
          return false;
        } finally {
          hudPolling = false;
        }
      };
      const showing = await pollHud();
      if (generation !== hudGeneration) return { status: "stopped" };
      hudTimer = setInterval(() => {
        environmentMissionHudController?.tick();
        void pollHud();
      }, 1_000);
      return { status: showing ? "showing" : "waiting" };
    });

  let messageCloudProfileId: string | null = null;
  let messageCloudOwnerTimer: NodeJS.Timeout | null = null;
  let codexMirrorReader: CodexConversationReader | null = null;
  let codexMirrorTimer: NodeJS.Timeout | null = null;
  let checkingMessageCloudOwner = false;
  let messageCloudIntentGeneration = 0;
  const clearMessageCloudOwnerTimer = () => {
    if (messageCloudOwnerTimer) clearInterval(messageCloudOwnerTimer);
    messageCloudOwnerTimer = null;
  };
  const stopCodexMirrorReader = () => {
    if (codexMirrorTimer) clearInterval(codexMirrorTimer);
    codexMirrorTimer = null;
    codexMirrorReader?.stop();
    codexMirrorReader = null;
  };
  messageCloudController = new MessageCloudController({
    openExternal: url => shell.openExternal(url),
    initialBounds: () => {
      const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
      const width = Math.min(430, area.width - 24);
      const height = Math.min(505, area.height - 24);
      return { x: area.x + area.width - width - 18,
        y: Math.min(area.y + 100, area.y + area.height - height - 12),
        width, height };
    },
    onVisibilityChange: visible => {
      if (!visible) {
        clearMessageCloudOwnerTimer();
        stopCodexMirrorReader();
        messageCloudProfileId = null;
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.setBackgroundThrottling(shouldThrottleRendererForMessageCloud(
          messageCloudController?.status() ?? { visible: false, source: null }));
        mainWindow.webContents.send(DESKTOP_MESSAGE_CLOUD_STATE_CHANNEL,
          messageCloudController?.status() ?? { visible, source: null, helixConversationId: null });
      }
    },
    createWindow: () => new BrowserWindow({
      show: false, frame: false, transparent: true,
      backgroundMaterial: process.platform === "win32" ? "acrylic" : "none",
      backgroundColor: "#00000000", movable: true, resizable: false,
      minimizable: false, maximizable: false, fullscreenable: false,
      skipTaskbar: true, hasShadow: false,
      webPreferences: {
        preload: path.join(__dirname, "message-cloud-preload.cjs"),
        contextIsolation: true, nodeIntegration: false, sandbox: true,
        webSecurity: true, allowRunningInsecureContent: false,
        webviewTag: false, plugins: false, safeDialogs: true,
        spellcheck: false, navigateOnDragDrop: false,
      },
    }),
  });
  const mirrorDiagnostic = (code: string) => {
    if (__CASIMIR_PRIVATE_LOCAL_MVP__)
      appendCodexMirrorDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath),
        "desktop-codex-mirror-diagnostic.log"), code);
  };
  const mirrorTargetFailure = (status: number, body: Record<string, unknown> | null) => {
    // The owner-only target route returns bounded error codes. Preserve the
    // reason without copying response text, credentials, or provider content.
    const reason = typeof body?.error === "string" && /^[a-z][a-z0-9_]{2,80}$/.test(body.error)
      ? body.error : `http_${status}`;
    return new Error(`codex_mirror_target_${reason}`);
  };
  const resolveCodexMirrorTarget = async (rendererSession: Session, bindingId: string,
    chatId: string): Promise<string> => {
    // Local-service stalls are not a grant denial. Retry only transport
    // failures, never an HTTP rejection or an invalid owner grant. Both the
    // main and floating readers still verify this exact target after reading.
    for (let attempt = 0; attempt < 2; attempt++) {
      let response: Awaited<ReturnType<Session["fetch"]>>;
      try {
        response = await rendererSession.fetch(`${runtime.origin}/api/account/session/agent-connections/reasoning-bindings/${encodeURIComponent(bindingId)}/codex-mirror-target`, {
          method: "POST", cache: "no-store", credentials: "include",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ helix_conversation_id: chatId, approve_visible_transcript_read: true }),
          signal: AbortSignal.timeout(8_000),
        });
      } catch {
        if (attempt === 0) continue;
        throw new Error("codex_mirror_target_transport_unavailable");
      }
      const body = await response.json().catch(() => null) as Record<string, unknown> | null;
      if (!response.ok) throw mirrorTargetFailure(response.status, body);
      return codexMirrorTaskFromOwnerGrant(body, bindingId);
    }
    throw new Error("codex_mirror_target_transport_unavailable");
  };
  const closeMessageCloud = (reason = "unspecified") => {
    mirrorDiagnostic(`closed:${reason}`);
    messageCloudIntentGeneration += 1;
    clearMessageCloudOwnerTimer();
    stopCodexMirrorReader();
    messageCloudProfileId = null;
    messageCloudController?.stop();
  };
  stopMessageCloud = closeMessageCloud;
  ipcMain.on(DESKTOP_MESSAGE_CLOUD_CLOSE_CHANNEL, event => {
    if (messageCloudController?.isOverlaySender(event.sender.id)) closeMessageCloud("overlay_control");
  });
  ipcMain.handle(DESKTOP_MESSAGE_CLOUD_STOP_CHANNEL, event => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("message_cloud_sender_untrusted");
    closeMessageCloud("renderer_stop");
    return { status: "stopped" };
  });
  ipcMain.handle(DESKTOP_MESSAGE_CLOUD_STATUS_CHANNEL, event => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("message_cloud_sender_untrusted");
    return messageCloudController?.status() ??
      { visible: false, source: null, helixConversationId: null };
  });
  ipcMain.handle(DESKTOP_MESSAGE_CLOUD_SHOW_CHANNEL, async (event, frame: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("message_cloud_sender_untrusted");
    const intentGeneration = ++messageCloudIntentGeneration;
    try {
      const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
      if (intentGeneration !== messageCloudIntentGeneration) return { status: "stopped" };
      if (messageCloudProfileId && messageCloudProfileId !== account.profileId)
        closeMessageCloud("account_changed_during_show");
      if (intentGeneration !== messageCloudIntentGeneration) return { status: "stopped" };
      const shown = await messageCloudController?.show(frame) ?? false;
      if (!shown) return { status: "unavailable" };
      // A visible cloud can change source without closing its native window.
      // Reconcile priority after every accepted frame, not only on open/close.
      mainWindow.webContents.setBackgroundThrottling(shouldThrottleRendererForMessageCloud(
        messageCloudController?.status() ?? { visible: false, source: null }));
      messageCloudProfileId = account.profileId;
      if (!messageCloudOwnerTimer) messageCloudOwnerTimer = setInterval(() => {
        if (checkingMessageCloudOwner || !mainWindow || !messageCloudProfileId) return;
        checkingMessageCloudOwner = true;
        void resolveActiveDesktopAccount(runtime, mainWindow.webContents.session)
          .then(current => { if (current.profileId !== messageCloudProfileId) closeMessageCloud("account_changed"); })
          .catch(() => closeMessageCloud("account_check_failed"))
          .finally(() => { checkingMessageCloudOwner = false; });
      }, 10_000);
      return { status: "showing" };
    } catch {
      closeMessageCloud("ordinary_cloud_show_failed");
      return { status: "unavailable" };
    }
  });

  ipcMain.handle(DESKTOP_CODEX_MIRROR_SHOW_CHANNEL, async (event, selection: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("codex_mirror_sender_untrusted");
    if (!__CASIMIR_PRIVATE_LOCAL_MVP__) return { status: "unavailable" };
    const requested = selection && typeof selection === "object" ? selection as Record<string, unknown> : null;
    const bindingId = typeof requested?.bindingId === "string" ? requested.bindingId.trim() : "";
    const chatId = typeof requested?.helixConversationId === "string" ? requested.helixConversationId.trim() : "";
    if (!bindingId || bindingId.length > 320 || !chatId || chatId.length > 256)
      return { status: "unavailable" };
    closeMessageCloud("mirror_show_replacement");
    const generation = messageCloudIntentGeneration;
    const rendererSession = event.sender.session;
    const resolveTarget = () => resolveCodexMirrorTarget(rendererSession, bindingId, chatId);
    try {
      const account = await resolveActiveDesktopAccount(runtime, rendererSession);
      const taskId = await resolveTarget();
      if (generation !== messageCloudIntentGeneration) return { status: "stopped" };
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) return { status: "unavailable", code: "codex_mirror_binary_unavailable" };
      const reader = new CodexConversationReader(binary);
      codexMirrorReader = reader;
      const turns = await reader.readLastThree(taskId);
      if (generation !== messageCloudIntentGeneration) return { status: "stopped" };
      const current = await resolveActiveDesktopAccount(runtime, rendererSession);
      if (current.profileId !== account.profileId || await resolveTarget() !== taskId)
        throw new Error("codex_mirror_owner_grant_changed");
      if (generation !== messageCloudIntentGeneration) return { status: "stopped" };
      const shown = await messageCloudController?.show({
        schema: "helix.codex_conversation_cloud_frame.v1", taskId, helixConversationId: chatId, turns,
      }) ?? false;
      if (!shown) throw new Error("codex_mirror_window_unavailable");
      messageCloudProfileId = account.profileId;
      let lastVerifiedTurns = turns;
      let consecutiveReadFailures = 0;
      // Keep poll admission local to this exact task/session. A stopped prior
      // poll can settle after a replacement starts; its finally must never
      // clear the replacement's busy flag and admit out-of-order reads.
      let pollBusy = false;
      codexMirrorTimer = setInterval(() => {
        if (pollBusy || generation !== messageCloudIntentGeneration) return;
        pollBusy = true;
        void (async () => {
          const current = await resolveActiveDesktopAccount(runtime, rendererSession);
          if (current.profileId !== account.profileId || await resolveTarget() !== taskId)
            throw new Error("codex_mirror_owner_grant_changed");
          let next;
          try {
            next = await reader.readLastThree(taskId);
          } catch (error) {
            const retryable = error instanceof Error && [
              "codex_mirror_transport_closed", "codex_mirror_transport_error",
              "codex_mirror_request_timeout",
            ].includes(error.message);
            if (!retryable || ++consecutiveReadFailures > 3) throw error;
            if (generation !== messageCloudIntentGeneration) return;
            const stillAuthorized = await resolveActiveDesktopAccount(runtime, rendererSession);
            if (stillAuthorized.profileId !== account.profileId || await resolveTarget() !== taskId)
              throw new Error("codex_mirror_owner_grant_changed");
            if (generation !== messageCloudIntentGeneration) return;
            if (!await messageCloudController?.show({
              schema: "helix.codex_conversation_cloud_frame.v1", taskId, helixConversationId: chatId,
              turns: lastVerifiedTurns, sourceStatus: "reconnecting",
            })) throw new Error("codex_mirror_window_unavailable");
            return;
          }
          const stillAuthorized = await resolveActiveDesktopAccount(runtime, rendererSession);
          if (stillAuthorized.profileId !== account.profileId || await resolveTarget() !== taskId)
            throw new Error("codex_mirror_owner_grant_changed");
          if (generation !== messageCloudIntentGeneration) return;
          consecutiveReadFailures = 0;
          lastVerifiedTurns = next;
          if (!await messageCloudController?.show({
            schema: "helix.codex_conversation_cloud_frame.v1", taskId, helixConversationId: chatId, turns: next,
            sourceStatus: "live",
          })) throw new Error("codex_mirror_window_unavailable");
        })().catch(error => { if (generation === messageCloudIntentGeneration) {
          const code = error instanceof Error && /^(codex_mirror_[a-z0-9_]+)$/.test(error.message)
            ? error.message : "authorization_or_source_unavailable";
          closeMessageCloud(`poll:${code}`);
        } })
          .finally(() => { pollBusy = false; });
      }, 2_500);
      return { status: "showing" };
    } catch (error) {
      if (generation === messageCloudIntentGeneration) {
        const code = error instanceof Error && /^(codex_mirror_[a-z0-9_]+)$/.test(error.message)
          ? error.message : "authorization_or_source_unavailable";
        closeMessageCloud(`show:${code}`);
        return { status: "unavailable", code };
      }
      return { status: "unavailable" };
    }
  });

  // The private Console and floating cloud read the same bounded stored-turn
  // projection. This path never resumes, steers, or writes the Codex task.
  let panelMirrorReader: CodexConversationReader | null = null;
  let panelMirrorTaskId: string | null = null;
  let panelMirrorIdleTimer: NodeJS.Timeout | null = null;
  let activityMirrorReader: CodexConversationReader | null = null;
  let activityMirrorIdleTimer: NodeJS.Timeout | null = null;
  type PendingMirrorRead = { reader: CodexConversationReader; taskId: string;
    promise: ReturnType<CodexConversationReader["readRecent"]> };
  let panelMirrorPendingRead: PendingMirrorRead | null = null;
  // One low-latency reader can request distinct exact-task threads through
  // the same local app-server. Each request still rechecks its own owner grant.
  // Do not stop another chat's in-flight read just because the task ID differs.
  const activityMirrorPendingReads = new Map<string, PendingMirrorRead>();
  const stopPanelMirrorReader = () => {
    if (panelMirrorIdleTimer) clearTimeout(panelMirrorIdleTimer);
    panelMirrorIdleTimer = null;
    panelMirrorReader?.stop();
    panelMirrorReader = null;
    panelMirrorTaskId = null;
    panelMirrorPendingRead = null;
  };
  const stopActivityMirrorReader = () => {
    if (activityMirrorIdleTimer) clearTimeout(activityMirrorIdleTimer);
    activityMirrorIdleTimer = null;
    activityMirrorReader?.stop();
    activityMirrorReader = null;
    activityMirrorPendingReads.clear();
  };
  ipcMain.handle(DESKTOP_CODEX_MIRROR_READ_CHANNEL, async (event, selection: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("codex_mirror_sender_untrusted");
    if (!__CASIMIR_PRIVATE_LOCAL_MVP__) return { status: "unavailable" };
    const requested = selection && typeof selection === "object" ? selection as Record<string, unknown> : null;
    const bindingId = typeof requested?.bindingId === "string" ? requested.bindingId.trim() : "";
    const chatId = typeof requested?.helixConversationId === "string" ? requested.helixConversationId.trim() : "";
    // Keep routine reads bounded: this is a recent-conversation preview, not
    // a history export. Deep scans of a long active task can starve the local
    // app-server and the separate low-latency floating activity read.
    const visibleLimit = requested?.visibleLimit === 3 ? 3 : 12;
    const activityRead = visibleLimit === 3;
    if (!bindingId || bindingId.length > 320 || !chatId || chatId.length > 256)
      return { status: "unavailable" };
    const rendererSession = event.sender.session;
    let readReader: CodexConversationReader | null = null;
    let ownerResolvedTaskId: string | null = null;
    let ownerProfileId: string | null = null;
    let readStage: "account_before" | "target_before" | "reader" | "account_after" |
      "target_after" = "account_before";
    const resolveTarget = () => resolveCodexMirrorTarget(rendererSession, bindingId, chatId);
    try {
      const account = await resolveActiveDesktopAccount(runtime, rendererSession);
      readStage = "target_before";
      const taskId = await resolveTarget();
      ownerProfileId = account.profileId;
      ownerResolvedTaskId = taskId;
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) throw new Error("codex_mirror_binary_unavailable");
      // Main history and the floating last-three feed use independent local
      // app-server readers. A slow deep-history read must not stop or replace
      // the activity reader (and vice versa) on an individual timeout.
      if (activityRead) {
        if (!activityMirrorReader) activityMirrorReader = new CodexConversationReader(binary);
        readReader = activityMirrorReader;
      } else {
        if (panelMirrorTaskId !== taskId) {
          stopPanelMirrorReader();
          panelMirrorReader = new CodexConversationReader(binary);
          panelMirrorTaskId = taskId;
        }
        readReader = panelMirrorReader;
      }
      // Activity needs a low-latency last-three frame. The scrollable main
      // conversation may scan deeper for visible commentary updates.
      readStage = "reader";
      // Polls can overlap while app-server pagination is still in flight.
      // Share that exact lane/task read and disarm its idle timer until it
      // settles; otherwise the timer can retire a live reader and falsely
      // report codex_mirror_task_changed for an unchanged owner binding.
      let pendingRead = activityRead ? activityMirrorPendingReads.get(taskId) : panelMirrorPendingRead;
      if (!pendingRead || pendingRead.reader !== readReader || pendingRead.taskId !== taskId) {
        if (activityRead) {
          if (activityMirrorIdleTimer) clearTimeout(activityMirrorIdleTimer);
          activityMirrorIdleTimer = null;
        } else {
          if (panelMirrorIdleTimer) clearTimeout(panelMirrorIdleTimer);
          panelMirrorIdleTimer = null;
        }
        pendingRead = { reader: readReader!, taskId,
          promise: readReader!.readRecent(taskId, visibleLimit, activityRead ? 1 : 3) };
        if (activityRead) activityMirrorPendingReads.set(taskId, pendingRead);
        else panelMirrorPendingRead = pendingRead;
      }
      let turns: Awaited<ReturnType<CodexConversationReader["readRecent"]>>;
      try { turns = await pendingRead.promise; }
      finally {
        if (activityRead && activityMirrorPendingReads.get(taskId) === pendingRead)
          activityMirrorPendingReads.delete(taskId);
        if (!activityRead && panelMirrorPendingRead === pendingRead) panelMirrorPendingRead = null;
      }
      readStage = "account_after";
      const current = await resolveActiveDesktopAccount(runtime, rendererSession);
      readStage = "target_after";
      if (current.profileId !== account.profileId || await resolveTarget() !== taskId)
        throw new Error("codex_mirror_owner_grant_changed");
      if (activityRead ? activityMirrorReader !== readReader : panelMirrorTaskId !== taskId)
        throw new Error("codex_mirror_task_changed");
      if (activityRead) {
        if (activityMirrorIdleTimer) clearTimeout(activityMirrorIdleTimer);
        activityMirrorIdleTimer = setTimeout(stopActivityMirrorReader, 30_000);
      } else {
        if (panelMirrorIdleTimer) clearTimeout(panelMirrorIdleTimer);
        panelMirrorIdleTimer = setTimeout(stopPanelMirrorReader, 30_000);
      }
      return { status: "ready", frame: {
        schema: "helix.codex_conversation_cloud_frame.v1", taskId,
        helixConversationId: chatId, turns,
      } };
    } catch (error) {
      const reason = error instanceof Error ? error.message : "";
      const code = /^codex_mirror_[a-z0-9_]+$/.test(reason) ? reason
        : readStage === "reader" ? "codex_mirror_reader_or_transport_error"
          : `codex_mirror_${readStage}_failed`;
      mirrorDiagnostic(`panel_read:${readStage}:${code}`);
      // A local app-server read may time out while the owner grant remains
      // valid. Recheck that exact grant before asking the renderer to retain
      // its last verified frame; unknown account/target failures fail closed.
      let retryable = false;
      if (readReader && ownerResolvedTaskId && ownerProfileId &&
          isRetryableCodexMirrorReadFailure(code)) {
        try {
          const current = await resolveActiveDesktopAccount(runtime, rendererSession);
          retryable = current.profileId === ownerProfileId &&
            await resolveTarget() === ownerResolvedTaskId &&
            (activityRead ? activityMirrorReader === readReader : panelMirrorTaskId === ownerResolvedTaskId);
        } catch { /* No fresh owner verification: clear the renderer frame. */ }
      }
      // A previous task's late failure must not stop a newer task or the
      // other surface's reader.
      if (activityRead) {
        // A revoked/changed grant for one saved chat is not a failure of the
        // shared local reader used by the other authorized chats.
        if (readStage === "reader" && readReader && activityMirrorReader === readReader)
          stopActivityMirrorReader();
      } else if (!readReader || panelMirrorReader === readReader) stopPanelMirrorReader();
      return { status: retryable ? "retryable" : "unavailable", code };
    }
  });

  const streamGrants = new CodexStreamReadGrants({
    userDataPath: app.getPath("userData"),
    deviceId: loadOrCreateDesktopDeviceIdentity({ userDataPath: app.getPath("userData") }).deviceId,
    storage: safeStorage,
  });
  let streamReader: CodexConversationReader | null = null;
  let streamReaderIdle: NodeJS.Timeout | null = null;
  const streamAccount = async (rendererSession: Session) => {
    try { return await resolveActiveDesktopAccount(runtime, rendererSession); }
    catch (error) {
      if (error instanceof Error && error.message === "mcp_tunnel_active_account_session_required")
        streamGrants.clear();
      throw error;
    }
  };
  // A grant remains across EXE restarts, but an observed sign-out clears it.
  // This timer never reads a Codex task; it only checks the local account.
  setInterval(() => {
    const owner = mainWindow;
    if (!owner || owner.isDestroyed()) return;
    void streamAccount(owner.webContents.session).catch(() => {});
  }, 30_000).unref();
  ipcMain.handle(DESKTOP_CODEX_STREAM_GRANTS_CHANNEL, async (event, value: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents)
      throw new Error("codex_stream_sender_untrusted");
    const request = value && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown> : null;
    const operation = request?.operation;
    if (!["list", "grant", "revoke", "read", "resume-read", "resume-save", "resume-clear"].includes(String(operation)))
      return { status: "unavailable", code: "codex_stream_operation_invalid" };
    let account;
    try { account = await streamAccount(event.sender.session); }
    catch { return { status: "unavailable", code: "codex_stream_account_required" }; }
    try {
      if (operation === "list") return { status: "ready", deviceRef: streamGrants.deviceRef,
        grants: streamGrants.list(account.profileId) };
      if (operation === "resume-read" || operation === "resume-save" || operation === "resume-clear") {
        const roomId = typeof request?.roomId === "string" ? request.roomId : "";
        if (!isCodexStreamRoomId(roomId))
          return { status: "unavailable", code: "codex_stream_resume_invalid" };
        if (operation === "resume-read") return { status: "ready",
          selection: streamGrants.resumeSelection(account.profileId, roomId) };
        if (operation === "resume-clear") {
          streamGrants.clearResumeSelection(account.profileId, roomId);
          return { status: "ready", selection: null };
        }
        const selection = request?.selection;
        if (!selection || typeof selection !== "object" || Array.isArray(selection))
          return { status: "unavailable", code: "codex_stream_resume_invalid" };
        const candidate = selection as Record<string, unknown>;
        const approvalId = candidate.approvalId;
        const expiresAt = candidate.expiresAt;
        const durationHours = candidate.durationHours;
        if (candidate.mode !== "all" && candidate.mode !== "selected" ||
            !Array.isArray(candidate.sourceRefs) ||
            candidate.sourceRefs.some(ref => typeof ref !== "string") ||
            typeof approvalId !== "string" || typeof expiresAt !== "string" ||
            durationHours !== 1 && durationHours !== 8 && durationHours !== 24)
          return { status: "unavailable", code: "codex_stream_resume_invalid" };
        streamGrants.saveResumeSelection(account.profileId, roomId,
          candidate.mode, candidate.sourceRefs as string[],
          { approvalId, expiresAt, durationHours });
        return { status: "ready", selection: streamGrants.resumeSelection(account.profileId, roomId) };
      }
      if (operation === "grant") {
        const link = typeof request?.link === "string" ? request.link.trim() : "";
        const sourceRef = discordStreamSourceRef(link);
        const title = typeof request?.title === "string" ? request.title.trim() : "";
        const helixConversationId = typeof request?.helixConversationId === "string"
          ? request.helixConversationId.trim() : null;
        const bindingId = typeof request?.bindingId === "string"
          ? request.bindingId.trim() : null;
        if (!sourceRef || !title || title.length > 120 ||
            Boolean(helixConversationId) !== Boolean(bindingId))
          return { status: "unavailable", code: "codex_stream_grant_invalid" };
        const taskId = sourceRef.slice("codex-thread:".length);
        if (bindingId && helixConversationId &&
            await resolveCodexMirrorTarget(event.sender.session, bindingId, helixConversationId) !== taskId)
          return { status: "unavailable", code: "codex_stream_binding_mismatch" };
        const binary = findInstalledCodexDesktopBinary();
        if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
        const reader = new CodexConversationReader(binary);
        try { await reader.readRecent(taskId, 3, 1); }
        finally { reader.stop(); }
        const current = await streamAccount(event.sender.session);
        if (current.profileId !== account.profileId ||
            bindingId && helixConversationId &&
            await resolveCodexMirrorTarget(event.sender.session, bindingId, helixConversationId) !== taskId)
          return { status: "unavailable", code: "codex_stream_grant_changed" };
        const grant = streamGrants.add(account.profileId, link, title, helixConversationId);
        return { status: "ready", deviceRef: streamGrants.deviceRef, grant };
      }
      const sourceRef = typeof request?.sourceRef === "string" ? request.sourceRef : "";
      if (!streamGrants.has(account.profileId, sourceRef))
        return { status: "unavailable", code: "codex_stream_grant_not_found" };
      if (operation === "revoke") {
        streamGrants.revoke(account.profileId, sourceRef);
        return { status: "ready", deviceRef: streamGrants.deviceRef,
          sourceRef, revoked: true };
      }
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
      if (!streamReader) streamReader = new CodexConversationReader(binary);
      if (streamReaderIdle) clearTimeout(streamReaderIdle);
      const taskId = sourceRef.slice("codex-thread:".length);
      const turns = await streamReader.readRecent(taskId, 3, 1);
      const current = await streamAccount(event.sender.session);
      if (current.profileId !== account.profileId ||
          !streamGrants.has(account.profileId, sourceRef))
        return { status: "unavailable", code: "codex_stream_grant_changed" };
      streamReaderIdle = setTimeout(() => { streamReader?.stop(); streamReader = null; }, 30_000);
      return { status: "ready", sourceRef, frame: {
        schema: "helix.codex_conversation_cloud_frame.v1", taskId,
        helixConversationId: sourceRef, turns,
      } };
    } catch (error) {
      const code = error instanceof Error && /^codex_[a-z0-9_]+$/u.test(error.message)
        ? error.message : "codex_stream_unavailable";
      return { status: "unavailable", code };
    }
  });

  ipcMain.handle(DESKTOP_RUNTIME_SNAPSHOT_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return Object.freeze({
      schemaVersion: DESKTOP_RUNTIME_SNAPSHOT_SCHEMA_VERSION,
      surface: "desktop_native",
      serviceOrigin: runtime.origin,
      capabilities: runtimeCapabilities,
    });
  });
  let solarSavePending = false;
  ipcMain.handle(DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL, async (event, text: unknown) => {
    if (solarSavePending) return { status: "failed", reason: "Another observation save is pending" };
    solarSavePending = true;
    try {
      const authorize = async () => {
        const assertSender = () => {
          if (!isSolarObservationSaveSenderTrusted({ sender: event.sender, frame: event.senderFrame,
              owner: mainWindow, trustedUrl: url => isTrustedRendererUrl(url, runtime.origin) }))
            throw new Error("Untrusted observation save sender");
        };
        assertSender();
        await assertDeveloperAccount(event.sender.session, "solar_observation_developer_account_required", AbortSignal.timeout(5000));
        assertSender();
      };
      return await createSolarObservationSaver({ authorize, selectDestination: async () => {
        if (!mainWindow || mainWindow.isDestroyed()) throw new Error("Observation window closed");
        const selected = await dialog.showSaveDialog(mainWindow, {
          title: "Save verified solar observation (original FITS not included)",
          defaultPath: `solar-observation-${Date.now()}.json`,
          filters: [{ name: "Observation snapshot", extensions: ["json"] }],
        });
        return solarObservationDialogDestination(selected);
      } })(text);
    } finally {
      solarSavePending = false;
    }
  });
  ipcMain.handle(DESKTOP_WORKSTATION_GUIDANCE_PENDING_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const pending = pendingWorkstationGuidance;
    pendingWorkstationGuidance = null;
    if (!pending || pending.expiresAt < Date.now()) {
      appendStartupJournal(
        runtime.startupJournal,
        "host",
        "workstation pending guidance unavailable",
        runtime.secret,
      );
      return null;
    }
    appendStartupJournal(
      runtime.startupJournal,
      "host",
      "workstation pending guidance consumed by target renderer",
      runtime.secret,
    );
    return pending.payload;
  });
  ipcMain.handle(DESKTOP_UPDATE_STATE_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return updater.getState();
  });
  ipcMain.handle(DESKTOP_PRIVATE_DEV_UPDATE_STATE_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    return await readPrivateDevUpdateState(privateDevUpdateContext);
  });
  ipcMain.handle(DESKTOP_PRIVATE_DEV_UPDATE_RESTART_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "developer_session_required");
    const state = await readPrivateDevUpdateState(privateDevUpdateContext);
    if (!privateDevUpdateContext || state.phase !== "ready" || privateDevHandoffStarting) {
      return { ...state, phase: "error", errorCode: "private_channel_handoff_not_ready" };
    }
    const gameState = inspectMinecraftProcessForPrivateRestart();
    if (gameState !== "clear") {
      return { ...state, phase: "error", errorCode: gameState === "minecraft_running"
        ? "minecraft_must_close_before_update" : "minecraft_process_check_unavailable" };
    }
    privateDevHandoffStarting = true;
    try {
      await startPrivateDevHandoff(privateDevUpdateContext, state, process.pid);
      const closeTimer = setTimeout(() => app.quit(), 200);
      closeTimer.unref?.();
      return { ...state, phase: "restarting", errorCode: null };
    } catch {
      privateDevHandoffStarting = false;
      return { ...state, phase: "error", errorCode: "private_channel_handoff_start_failed" };
    }
  });
  ipcMain.handle(DESKTOP_TEXTURE_PACK_STATE_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return texturePackOverlayController?.getState();
  });
  ipcMain.handle(DESKTOP_TEXTURE_PACK_SHOW_CHANNEL, async (event, config: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    try {
      await assertDeveloperAccount(event.sender.session);
    } catch (error) {
      texturePackOverlayController?.stop("developer_account_required");
      throw error;
    }
    if (!texturePackOverlayController) throw new Error("realtime_texture_pack_overlay_unavailable");
    return texturePackOverlayController.show(config);
  });
  ipcMain.handle(DESKTOP_TEXTURE_PACK_FRAME_CHANNEL, async (event, frame: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    try {
      await assertDeveloperAccount(event.sender.session);
    } catch (error) {
      texturePackOverlayController?.stop("developer_account_required");
      throw error;
    }
    if (!texturePackOverlayController) throw new Error("realtime_texture_pack_overlay_unavailable");
    return texturePackOverlayController.updateFrame(frame);
  });
  ipcMain.handle(DESKTOP_TEXTURE_PACK_REVEAL_CHANNEL, async (event, reveal: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (reveal !== true) await assertDeveloperAccount(event.sender.session);
    if (!texturePackOverlayController) throw new Error("realtime_texture_pack_overlay_unavailable");
    return texturePackOverlayController.revealOriginal(reveal);
  });
  ipcMain.handle(DESKTOP_TEXTURE_PACK_STOP_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return texturePackOverlayController?.stop("user_stopped");
  });
  ipcMain.handle(DESKTOP_UPDATE_CHECK_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return updater.check();
  });
  ipcMain.handle(DESKTOP_UPDATE_DOWNLOAD_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return updater.download();
  });
  ipcMain.handle(DESKTOP_UPDATE_INSTALL_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return updater.install();
  });
  ipcMain.handle(DESKTOP_CODEX_PLUGIN_STATE_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return codexIntegration.state;
  });
  ipcMain.handle(DESKTOP_ROOM_SERVICE_OPEN_CHANNEL, async (event, input: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const authority = resolveDesktopRoomAuthority(
      process.env.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN,
      process.env.HELIX_AGENT_OAUTH_AUDIENCE,
    );
    const url = roomServiceNavigationUrl(input, authority);
    await shell.openExternal(url);
    return Object.freeze({ opened: true });
  });
  ipcMain.handle(DESKTOP_PUBLISHER_ACCOUNT_OPEN_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    // Fixed publisher address: no renderer-supplied URL or token is accepted.
    await shell.openExternal("https://casimirbot.com/account");
    return Object.freeze({ opened: true });
  });
  ipcMain.handle(DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL,
    async (event, action: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !["inspect", "start", "check", "disconnect"].includes(String(action)))
        return { phase: "unavailable", detail: "Invalid device-connection request." };
      let account: ActiveDesktopAccount;
      try { account = await resolveActiveDesktopAccount(runtime, event.sender.session,
        AbortSignal.timeout(5_000)); }
      catch { return { phase: "unavailable", detail: "Sign in to this harness profile first." }; }
      const client = runtime.managedAiDeviceLinkClient;
      if (action === "start") return client.start(account.profileId);
      if (action === "check") return client.check(account.profileId);
      if (action === "disconnect") return await client.disconnect(account.profileId);
      return client.inspect(account.profileId);
    });
  ipcMain.handle(DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL,
    async (event, prompt: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || typeof prompt !== "string" || !prompt.trim() ||
          Buffer.byteLength(prompt, "utf8") > 4096)
        return { ok: false, code: "invalid_request" };
      let account: ActiveDesktopAccount;
      try { account = await resolveActiveDesktopAccount(runtime, event.sender.session,
        AbortSignal.timeout(5_000)); }
      catch { return { ok: false, code: "sign_in_required" }; }
      try {
        const answer = await runtime.managedAiDeviceLinkClient.answer(account.profileId, prompt);
        return { ok: true, answer };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CODEX_PLUGIN_OPEN_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (codexIntegration.state.status !== "ready") {
      throw new Error("Codex plugin installation is unavailable in this build");
    }
    const currentIntegration = await reinspectCodexPluginIntegration(
      codexIntegration,
    );
    if (currentIntegration.state.status !== "ready") {
      throw new Error("Codex plugin bundle changed after startup");
    }
    await shell.openExternal(
      buildCodexPluginDeepLink(currentIntegration.marketplaceFile),
    );
    return currentIntegration.state;
  });
  let auth0ProfileAttempt = 0;
  ipcMain.handle(
    DESKTOP_AUTH0_PROFILE_SIGN_IN_CHANNEL,
    async (event) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      const owner = mainWindow;
      if (!owner || owner.isDestroyed() || event.sender.id !== owner.webContents.id)
        throw new Error("Profile sign-in requires the main harness window");
      const attempt = ++auth0ProfileAttempt;
      await activeAuth0ProfileCallback?.close();
      activeAuth0ProfileCallback = null;
      const response = await fetch(`${runtime.origin}/api/auth/auth0/desktop-start`, {
        method: "POST",
        headers: { Accept: "application/json", [DESKTOP_SESSION_HEADER]: runtime.secret },
        signal: AbortSignal.timeout(5_000),
      });
      const started = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      if (!response.ok || started?.ok !== true ||
          typeof started.authorization_url !== "string" ||
          typeof started.claim_ref !== "string" ||
          !/^[A-Za-z0-9_-]{32,128}$/u.test(started.claim_ref) ||
          !isAllowedDesktopAuth0ProfileAuthorizationUrl(started.authorization_url, {
            issuer: process.env.HELIX_AGENT_OAUTH_ISSUER,
            clientId: process.env.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
            redirectUri: "http://127.0.0.1:1522/api/auth/auth0/callback",
          })) throw new Error("Browser profile sign-in could not be started");
      let profileLease: Auth0LoopbackCallbackLease | null = null;
      if (runtime.port !== 1522) {
        profileLease = await startAuth0LoopbackCallback({
          expectedState: new URL(started.authorization_url).searchParams.get("state") ?? "",
          port: 1522,
          callbackPath: "/api/auth/auth0/callback",
          onCallback: async (callbackUrl) => {
            if (auth0ProfileAttempt !== attempt || quitting) return;
            try {
              const callback = new URL(callbackUrl);
              const forwarded = await fetch(`${runtime.origin}${callback.pathname}${callback.search}`, {
                headers: { [DESKTOP_SESSION_HEADER]: runtime.secret },
                redirect: "manual",
                signal: AbortSignal.timeout(20_000),
              });
              if (!forwarded.ok) throw new Error("Profile callback rejected");
            } catch {
              if (auth0ProfileAttempt !== attempt || mainWindow !== owner || owner.isDestroyed()) return;
              ++auth0ProfileAttempt;
              void owner.loadURL(`${runtime.origin}/desktop?panels=account-session&focus=account-session&auth0_account=session_creation_failed`);
            }
          },
        });
        if (auth0ProfileAttempt !== attempt || quitting) {
          await profileLease.close();
          throw new Error("Browser profile sign-in was cancelled");
        }
        activeAuth0ProfileCallback = profileLease;
      }
      try {
        await shell.openExternal(started.authorization_url);
      } catch (error) {
        if (activeAuth0ProfileCallback === profileLease) activeAuth0ProfileCallback = null;
        await profileLease?.close();
        throw error;
      }
      const claimRef = started.claim_ref;
      void (async () => {
        try {
        const expiresAt = Date.parse(String(started.expires_at ?? ""));
        while (Date.now() < expiresAt && !quitting && mainWindow === owner &&
            !owner.isDestroyed() && auth0ProfileAttempt === attempt) {
          await new Promise(resolve => setTimeout(resolve, 1_000));
          if (quitting || mainWindow !== owner || owner.isDestroyed() || auth0ProfileAttempt !== attempt) return;
          const claimResponse = await fetch(`${runtime.origin}/api/auth/auth0/desktop-claim`, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json",
              [DESKTOP_SESSION_HEADER]: runtime.secret },
            body: JSON.stringify({ claim_ref: claimRef }),
            signal: AbortSignal.timeout(5_000),
          });
          if (auth0ProfileAttempt !== attempt) return;
          if (claimResponse.status === 202) continue;
          if (!claimResponse.ok) break;
          const cookie = claimResponse.headers.get("set-cookie") ?? "";
          const match = /^helix_session=([^;]+);/u.exec(cookie);
          const sessionId = match ? decodeURIComponent(match[1]) : "";
          if (!/^account_session:[0-9a-f-]{36}$/iu.test(sessionId)) break;
          await owner.webContents.session.cookies.set({ url: runtime.origin,
            name: "helix_session", value: sessionId, path: "/", httpOnly: true,
            sameSite: "lax", expirationDate: Date.now() / 1000 + 7 * 24 * 60 * 60 });
          if (mainWindow === owner && !owner.isDestroyed() && auth0ProfileAttempt === attempt)
            await owner.loadURL(`${runtime.origin}/desktop?panels=account-session&focus=account-session&auth0_account=linked`);
          return;
        }
        if (mainWindow === owner && !owner.isDestroyed() && auth0ProfileAttempt === attempt)
          await owner.loadURL(`${runtime.origin}/desktop?panels=account-session&focus=account-session&auth0_account=login_intent_expired`);
        } finally {
          if (profileLease && activeAuth0ProfileCallback === profileLease) {
            activeAuth0ProfileCallback = null;
            await profileLease.close();
          }
        }
      })().catch(() => {
        if (mainWindow === owner && !owner.isDestroyed() && auth0ProfileAttempt === attempt)
          void owner.loadURL(`${runtime.origin}/desktop?panels=account-session&focus=account-session&auth0_account=session_creation_failed`);
      });
      return Object.freeze({ opened: true });
    },
  );
  ipcMain.handle(
    DESKTOP_AUTH0_ACCOUNT_LINK_OPEN_CHANNEL,
    async (event, authorizationUrl: unknown) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (
        !isAllowedDesktopAuth0AuthorizationUrl(authorizationUrl, {
          issuer: process.env.HELIX_AGENT_OAUTH_ISSUER,
          clientId: process.env.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
        })
      ) {
        throw new Error("The Auth0 authorization request is invalid");
      }
      await armDesktopAuth0LoopbackCallback(runtime, authorizationUrl);
      try {
        await shell.openExternal(authorizationUrl);
      } catch (error) {
        await closeDesktopAuth0LoopbackCallback();
        throw error;
      }
      return Object.freeze({ opened: true });
    },
  );
  ipcMain.handle(
    DESKTOP_AUTH0_STEP_UP_OPEN_CHANNEL,
    async (event, authorizationUrl: unknown) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (
        !isAllowedDesktopAuth0StepUpAuthorizationUrl(authorizationUrl, {
          issuer: process.env.HELIX_AGENT_OAUTH_ISSUER,
          clientId: process.env.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
        })
      ) {
        throw new Error("The Auth0 MFA request is invalid");
      }
      const inspectionResponse = await fetch(
        `${runtime.origin}${DESKTOP_AUTH0_STEP_UP_INSPECT_PATH}`,
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            [DESKTOP_SESSION_HEADER]: runtime.secret,
          },
          body: JSON.stringify({ authorization_url: authorizationUrl }),
          signal: AbortSignal.timeout(5_000),
        },
      );
      const inspection = (await inspectionResponse.json().catch(() => null)) as
        | Record<string, unknown>
        | null;
      const purpose = helixStepUpPurposeSchema.safeParse(inspection?.purpose);
      if (!inspectionResponse.ok || inspection?.ok !== true || !purpose.success) {
        throw new Error("The Auth0 MFA request could not be verified");
      }
      const confirmation = await dialog.showMessageBox({
        type: "warning",
        title: "Confirm security step-up",
        message: "Continue to Auth0 multi-factor authentication?",
        detail: `CasimirBot verified this one-purpose request: ${purpose.data.replaceAll("_", " ")}. Authentication will authorize only that operation.`,
        buttons: ["Cancel", "Continue to Auth0"],
        defaultId: 0,
        cancelId: 0,
        noLink: true,
      });
      if (confirmation.response !== 1) {
        return Object.freeze({ opened: false, cancelled: true });
      }
      await armDesktopAuth0LoopbackCallback(runtime, authorizationUrl);
      try {
        await shell.openExternal(authorizationUrl);
      } catch (error) {
        await closeDesktopAuth0LoopbackCallback();
        throw error;
      }
      return Object.freeze({ opened: true, cancelled: false });
    },
  );
  ipcMain.handle(
    DESKTOP_ROBINHOOD_OAUTH_OPEN_CHANNEL,
    async (event, authorizationUrl: unknown) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (!isAllowedDesktopRobinhoodAuthorizationUrl(authorizationUrl)) {
        throw new Error("The Robinhood authorization request is invalid");
      }
      await shell.openExternal(authorizationUrl);
      return Object.freeze({ opened: true });
    },
  );
  ipcMain.handle(DESKTOP_MCP_TUNNEL_STATE_CHANNEL, (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    return tunnelController.getState();
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_CONFIGURE_CHANNEL, async (event, input: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    mcpTunnelRecoverySupervisor?.cancel("credentials_reconfigured");
    return tunnelController.configure(input);
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_START_CHANNEL, async (event, input: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const request = parseDesktopMcpTunnelStartRequest(input);
    if (!request) throw new Error("mcp_tunnel_start_request_invalid");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    mcpTunnelRecoverySupervisor?.cancel("scope_transition");
    return startDesktopMcpTunnelForUserSession({
      controller: tunnelController,
      accountSessionId: account.sessionId,
      accountType: account.accountType,
      requestedScope: request.scope,
    });
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_STOP_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    mcpTunnelRecoverySupervisor?.cancel("operator_stop");
    return tunnelController.stop();
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_CLEAR_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    mcpTunnelRecoverySupervisor?.cancel("credentials_cleared");
    return tunnelController.clear();
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_OPEN_ADMIN_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    const adminUrl = tunnelController.getAdminUiUrl();
    if (!adminUrl) throw new Error("Tunnel admin UI is unavailable");
    await shell.openExternal(adminUrl);
    return tunnelController.getState();
  });
  ipcMain.handle(DESKTOP_PRIVATE_ENVIRONMENT_STATE_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) throw new Error("private_install_arguments_not_allowed");
    return privateEnvironment.inspect(event.sender.session);
  });
  ipcMain.handle(DESKTOP_PRIVATE_ENVIRONMENT_INSTALL_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) throw new Error("private_install_arguments_not_allowed");
    return privateEnvironment.install(event.sender.session);
  });
  ipcMain.handle(DESKTOP_PRIVATE_ENVIRONMENT_INVALIDATE_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) throw new Error("private_install_arguments_not_allowed");
    const [permission, stopped] = await Promise.allSettled([
      clockPermission.invalidateAccount(), privateEnvironmentLifecycle.invalidate(event.sender.session),
    ]);
    if (permission.status === "rejected") return { stopped: false, error: "private_clock_permission_withdrawal_unconfirmed" };
    return stopped.status === "fulfilled" ? stopped.value : { stopped: false, error: "private_environment_stop_unconfirmed" };
  });
  const privateRemovalIpc = createPrivateRemovalIpcHandlers<Session>({
    mainSender: () => mainWindow?.webContents,
    isTrustedUrl: url => isTrustedRendererUrl(url, runtime.origin), owner: () => privateEnvironment,
  });
  ipcMain.handle(DESKTOP_PRIVATE_ENVIRONMENT_REMOVAL_STATE_CHANNEL, privateRemovalIpc.inspect);
  ipcMain.handle(DESKTOP_PRIVATE_ENVIRONMENT_REMOVE_CHANNEL, privateRemovalIpc.remove);
  const privateClockIpc = createPrivateClockIpcHandlers<Session>({
    mainSender: () => mainWindow?.webContents,
    isTrustedUrl: url => isTrustedRendererUrl(url, runtime.origin),
    // Installed runtime/isolation qualification remains open. Neither a
    // renderer flag nor server policy can enable execution in this build.
    runtimeAdmitted: privateApp.runtimeAdmitted,
    owner: () => privateEnvironment,
    permission: clockPermission,
  });
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_PREPARE_CHANNEL, privateClockIpc.prepare);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_OBSERVE_CHANNEL, privateClockIpc.observe);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_HISTORY_CHANNEL, privateClockIpc.history);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_STOP_CHANNEL, privateClockIpc.stop);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_PERMISSION_CHANNEL, privateClockIpc.permissionState);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_GRANT_CHANNEL, privateClockIpc.grantPermission);
  ipcMain.handle(DESKTOP_PRIVATE_CLOCK_REVOKE_CHANNEL, privateClockIpc.revokePermission);
  ipcMain.handle(DESKTOP_MINECRAFT_RUN_PROFILE_STATE_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    return inspectDesktopMinecraftRunProfile({
      userDataPath: app.getPath("userData"),
      ownerProfileId: account.profileId,
    });
  });
  ipcMain.handle(DESKTOP_MINECRAFT_RUN_PROFILE_SELECT_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    const selection = await dialog.showOpenDialog({
      title: "Select the Minecraft Fabric server profile",
      message: "Choose the dedicated-server folder containing config and server.properties.",
      properties: ["openDirectory", "dontAddToRecent"],
    });
    if (selection.canceled || selection.filePaths.length !== 1) {
      return inspectDesktopMinecraftRunProfile({
        userDataPath: app.getPath("userData"),
        ownerProfileId: account.profileId,
      });
    }
    return saveDesktopMinecraftRunProfile({
      userDataPath: app.getPath("userData"),
      ownerProfileId: account.profileId,
      runDirectory: selection.filePaths[0],
    });
  });
  ipcMain.handle(DESKTOP_MINECRAFT_PLAYER_PROFILE_SELECT_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    const selection = await dialog.showOpenDialog({
      title: "Select the Minecraft Fabric player profile",
      message: "Choose the client game directory containing config and mods.",
      properties: ["openDirectory", "dontAddToRecent"],
    });
    if (selection.canceled || selection.filePaths.length !== 1) {
      return inspectDesktopMinecraftRunProfile({
        userDataPath: app.getPath("userData"),
        ownerProfileId: account.profileId,
      });
    }
    return saveDesktopMinecraftPlayerGameDirectory({
      userDataPath: app.getPath("userData"),
      ownerProfileId: account.profileId,
      playerGameDirectory: selection.filePaths[0],
    });
  });
  ipcMain.handle(DESKTOP_MINECRAFT_RUN_PROFILE_CLEAR_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    return clearDesktopMinecraftRunProfile({
      userDataPath: app.getPath("userData"),
      ownerProfileId: account.profileId,
    });
  });
};

const createMainWindow = async (runtime: DesktopRuntime): Promise<void> => {
  const recordLoad = (event: RendererLoadDiagnostic) =>
    appendStartupJournal(runtime.startupJournal, "host", rendererLoadDiagnosticLabel(event), runtime.secret);
  const window = new BrowserWindow({
    width: 1440,
    title: desktopProfile.windowTitle,
    height: 920,
    minWidth: 900,
    minHeight: 640,
    show: false,
    backgroundColor: "#040915",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      plugins: false,
      safeDialogs: true,
      spellcheck: false,
      navigateOnDragDrop: false,
    },
  });

  // Page titles must not hide which credential/session profile this window uses.
  window.on("page-title-updated", (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  const privateSession = window.webContents.session;
  const invalidatePrivateEnvironment = () => { void privateEnvironmentLifecycle.invalidate(privateSession); };
  window.webContents.on("did-start-navigation", (details) => {
    if (details.isMainFrame) {
      invalidatePrivateEnvironment();
      stopEnvironmentMissionHud?.();
      if (!shouldKeepMessageCloudOnNavigation(details.url, runtime.origin))
        stopMessageCloud?.("main_frame_left_desktop_shell");
    }
  });
  window.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedRendererUrl(url, runtime.origin)) event.preventDefault();
  });
  window.webContents.on("did-finish-load", () => recordLoad({ kind: "load_finished" }));
  window.webContents.on("did-fail-load", (_event, errorCode, _description, _url, isMainFrame) => {
    recordLoad({ kind: "load_failed", errorCode, isMainFrame });
  });
  window.webContents.on("preload-error", () => recordLoad({ kind: "preload_failed" }));
  window.webContents.on("render-process-gone", (_event, details) => {
    recordLoad({ kind: "renderer_gone", reason: details.reason, exitCode: details.exitCode });
    invalidatePrivateEnvironment();
    texturePackOverlayController?.stop("renderer_gone");
    stopEnvironmentMissionHud?.();
    stopMessageCloud?.();
  });
  window.once("ready-to-show", () => {
    recordLoad({ kind: "ready_to_show" });
    window.show();
  });
  window.on("closed", () => {
    invalidatePrivateEnvironment();
    texturePackOverlayController?.stop("main_window_closed");
    stopEnvironmentMissionHud?.();
    stopMessageCloud?.();
    if (mainWindow === window) mainWindow = null;
  });

  mainWindow = window;
  recordLoad({ kind: "load_started" });
  try {
    await window.loadURL(`${runtime.origin}/desktop`);
  } catch (error) {
    recordLoad({ kind: "load_rejected" });
    throw error;
  }
};

// Opt-in private engineering window: separate in-memory cookies, same exact
// keyed native service. No account seed, persisted partition or native preload.
const createLocalGuestTestWindow = async (runtime: DesktopRuntime): Promise<void> => {
  if (!__CASIMIR_PRIVATE_LOCAL_MVP__ || process.env.CASIMIR_LOCAL_GUEST_WINDOW !== "1") return;
  const guestSession = session.fromPartition(`local-mvp-guest-${randomBytes(12).toString("hex")}`);
  installDesktopSessionSecurity(guestSession, { getTrustedRendererOrigin: () => runtime.origin });
  installSessionHeaderInjection(runtime, guestSession);
  const guestWindow = new BrowserWindow({
    width: 1100, height: 900, show: false, title: "Temporary local guest session",
    webPreferences: { session: guestSession, contextIsolation: true, nodeIntegration: false,
      sandbox: true, webSecurity: true, allowRunningInsecureContent: false,
      webviewTag: false, plugins: false, safeDialogs: true, spellcheck: false,
      navigateOnDragDrop: false },
  });
  guestWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  guestWindow.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedRendererUrl(url, runtime.origin)) event.preventDefault();
  });
  guestWindow.once("ready-to-show", () => guestWindow.show());
  await guestWindow.loadURL(`${runtime.origin}/desktop?panels=account-session&focus=account-session`);
};

const stopDesktopService = (): void => {
  stopMessageCloud?.();
  mcpTransitionGeneration += 1;
  if (mcpFullLeaseTimer) clearTimeout(mcpFullLeaseTimer);
  mcpFullLeaseTimer = null;
  const scopeRouter = mcpTunnelScopeRouter;
  mcpTunnelScopeRouter = null;
  void scopeRouter?.close();
  const runtime = desktopRuntime;
  desktopRuntime = null;
  if (!runtime) return;
  void runtime.providerCredentialBroker.close();
  void runtime.friendsPartiesCoordinationBroker?.close();
  void runtime.mcpTransitionBroker.close();
  if (runtime.child.exitCode === null) runtime.child.kill();
};

const protocolDiagnosticPath = path.join(app.getPath("userData"), "logs", "desktop-oauth-diagnostic.log");
// Fixed labels locate dispatch loss without exposing argv, OAuth state or codes.
appendOAuthDiagnostic(protocolDiagnosticPath, "process_entry");
const singleInstance = app.requestSingleInstanceLock();
if (!singleInstance) {
  app.quit();
} else {
  app.on("second-instance", (_event, commandLine) => {
    appendOAuthDiagnostic(protocolDiagnosticPath, "second_instance");
    const callbackUrl = extractDesktopAuth0Callback(commandLine);
    if (!callbackUrl) appendOAuthDiagnostic(protocolDiagnosticPath, "callback_unrecognized");
    if (callbackUrl) {
      if (desktopRuntime) {
        void completeDesktopAuth0Callback(desktopRuntime, callbackUrl);
      } else {
        pendingAuth0Callback = callbackUrl;
      }
    }
    if (!mainWindow) return;
    if (!mainWindow.isVisible()) mainWindow.show();
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.on("before-quit", (event) => {
    if (!desktopQuitCoordinator.beforeQuit(event)) return;
    quitting = true;
    void closeDesktopAuth0LoopbackCallback();
    void activeAuth0ProfileCallback?.close();
    mcpTunnelRecoverySupervisor?.cancel("operator_stop");
    void mcpTunnelController?.stop();
    texturePackOverlayController?.stop("desktop_quit");
    stopEnvironmentMissionHud?.();
    stopDesktopService();
  });

  app.on("window-all-closed", () => app.quit());

  void app.whenReady().then(async () => {
    try {
      await clearDesktopEphemeralWebCaches(session.defaultSession);
      installDesktopSessionSecurity(session.defaultSession, {
        getTrustedRendererOrigin: () => desktopRuntime?.origin ?? null,
      });
      const runtimeRoot = resolveRuntimeRoot();
      const codexIntegration = await inspectCodexPluginIntegration({
        marketplaceRoot: app.isPackaged
          ? path.join(runtimeRoot, "codex-marketplace")
          : resolveRepoRoot(),
        expectedTreeSha256: readCodexMarketplaceReceipt(runtimeRoot),
        requireIntegrityReceipt: app.isPackaged,
      });
      desktopRuntime = await startDesktopService();
      installSessionHeaderInjection(desktopRuntime);
      mcpTunnelScopeRouter = await startDesktopMcpTunnelScopeRouter({
        runtimeOrigin: desktopRuntime.origin,
      });
      const tunnelArtifact = readTunnelArtifact(runtimeRoot);
      let recoverySupervisor: DesktopMcpTunnelRecoverySupervisor | null = null;
      mcpTunnelController = new DesktopMcpTunnelController({
        binaryPath: tunnelArtifact.binaryPath,
        expectedBinarySha256: tunnelArtifact.executableSha256,
        binaryVersion: tunnelArtifact.version,
        userDataPath: app.getPath("userData"),
        runtimeOrigin: mcpTunnelScopeRouter.origin,
        desktopSessionSecret: desktopRuntime.secret,
        storage: safeStorage,
        stableMcpRoute: true,
        routeScope: (scope) => mcpTunnelScopeRouter?.setScope(scope),
        onUnexpectedExit: (event) => {
          recoverySupervisor?.trigger({
            accountSessionId: event.accountSessionId,
            reason: event.reason,
          });
        },
        publishState: (state) => {
          privateClockMcpPermission?.transportChanged(state.ready && state.scope === "full_helix_agent");
          for (const window of BrowserWindow.getAllWindows()) {
            if (isTrustedRendererUrl(window.webContents.getURL(), desktopRuntime?.origin ?? "")) {
              window.webContents.send(DESKTOP_MCP_TUNNEL_STATE_CHANNEL, state);
            }
          }
        },
      });
      recoverySupervisor = new DesktopMcpTunnelRecoverySupervisor({
        controller: mcpTunnelController,
        resolveAccount: async () => {
          const window = mainWindow;
          const runtime = desktopRuntime;
          if (!runtime || !window || window.isDestroyed()) {
            throw new Error("mcp_tunnel_native_window_unavailable");
          }
          return resolveActiveDesktopAccount(
            runtime,
            window.webContents.session,
          );
        },
      });
      mcpTunnelRecoverySupervisor = recoverySupervisor;
      registerDesktopIpc(desktopRuntime, codexIntegration, mcpTunnelController);
      await createMainWindow(desktopRuntime);
      await createLocalGuestTestWindow(desktopRuntime);
      if (pendingAuth0Callback) {
        const callbackUrl = pendingAuth0Callback;
        pendingAuth0Callback = null;
        await completeDesktopAuth0Callback(desktopRuntime, callbackUrl);
      }
      void autoStartConfiguredDesktopMcpTunnelReadOnly({
        controller: mcpTunnelController,
        resolveAccount: async () => {
          const window = mainWindow;
          const runtime = desktopRuntime;
          if (!runtime || !window || window.isDestroyed()) {
            throw new Error("mcp_tunnel_native_window_unavailable");
          }
          return resolveActiveDesktopAccount(
            runtime,
            window.webContents.session,
          );
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      dialog.showErrorBox("CasimirBot could not start", message);
      app.quit();
    }
  });
}

