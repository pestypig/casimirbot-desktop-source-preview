import { appendOAuthDiagnostic, oauthRejectionDiagnosticEvent } from "./oauth-diagnostic-journal";
import { appendCodexMirrorDiagnostic } from "./codex-mirror-diagnostic-journal";
import { createHelixAskDiagnosticJournal } from "./helix-ask-diagnostic-journal";
import { createEnvironmentActionTimingJournal } from "./environment-action-timing-journal";
import { appendStartupJournal, createStartupJournal, recordUnexpectedServiceExit,
  sanitizeServiceLog, type StartupJournal } from "./desktop-service-startup-journal";
import { LocalDeveloperAccess, developerKeyPair } from "./local-developer-access";
import { LocalDeveloperAccessController } from "./local-developer-access-controller";
import { readDeveloperUsbDocument, readDeveloperUsbGrantCandidates, writeDeveloperUsbDocument } from "./local-developer-usb-files";
import { DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL } from "./channels";
declare const __CASIMIR_LOCAL_DEVELOPER_ACCESS__: boolean;
declare const __CASIMIR_DESKTOP_BINARY_REPOSITORY__: string;
declare const __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__: string;
import { resolveDesktopProfile } from "./desktop-profile";
import { selectDesktopUpdateProfile } from "./desktop-update-profile-handoff";
import { shouldKeepMessageCloudOnNavigation } from "./message-cloud-navigation";
import { LiveConnectionStore } from "./live-connection-store";
import { createMusicDesktop } from "./local-music/desktop";
import { startMusicBroker } from "./local-music/broker";
import { DESKTOP_LOCAL_MUSIC_CHANNEL } from "./channels";
import { CappedMembershipNativeVoiceError, ManagedAiDeviceLinkClient,
  ManagedAiNativeTextError } from "./managed-ai-device-link";
import { watchCappedLiveOwnerReview } from "./capped-membership-live-owner-watch";
import { PersonalMcpInstallationKeyStore } from "./personal-mcp-installation-key-store";
import { PersonalMcpCredentialStore } from "./personal-mcp-credential-store";
import { PersonalMcpServiceIdentityStore } from
  "./personal-mcp-service-identity-store";
import { PersonalMcpP1PendingStore } from "./personal-mcp-p1-pending-store";
import { recoverPersonalMcpP1PendingEnrollment } from
  "./personal-mcp-p1-pending-recovery";
import { createDiscordPersonalStreamClient } from
  "./discord-personal-stream-client";
import { createDiscordIsolatedTranscriptionNativeHandler } from
  "./discord-isolated-transcription-native-handler";
import { createPersonalMcpVoiceClient } from
  "./personal-mcp-voice-client";
import { isApprovedPersonalMcpVoiceInvite } from
  "./personal-mcp-voice-contract-authorization";
import { createPersonalMcpDomainAuthorityHttpReader } from
  "../../../server/services/helix-account/personal-mcp-domain-authority-http";
import { isApprovedPersonalMcpDomainRegistration,
  parsePersonalMcpDomainTrust } from "./personal-mcp-device-registration-status";
import { parsePersonalMcpRegistrationAccount } from "./personal-mcp-device-registration-account";
import { personalMcpP1CompletionForAccount,
  type PersonalMcpP1Completion } from "./personal-mcp-p1-completion";
import { startPersonalMcpDeviceRegistrationLoopback,
  type PersonalMcpDeviceRegistrationLoopbackLease } from
  "./personal-mcp-device-registration-loopback";
import { startPersonalMcpP1Enrollment } from "./personal-mcp-p1-enrollment";
import { startPersonalMcpP1ApprovalLoopback,
  type PersonalMcpP1ApprovalLoopbackLease } from
  "./personal-mcp-p1-approval-loopback";
import { createPersonalMcpP1NativeContextReader,
  createPersonalMcpP1NativeDeviceSync } from
  "./personal-mcp-p1-native-context";
import { createPersonalMcpP1RollbackHttpClient,
  createPersonalMcpP1StartHttpClient,
  createPersonalMcpP1ResumeHttpClient,
  createPersonalMcpP1LookupHttpClient } from "./personal-mcp-p1-issue-http";
import { inspectPersonalMcpCodexRegistration,
  registerPersonalMcpWithCodex } from
  "./personal-mcp-codex-registration";
import { createPersonalMcpP1SelectedOwnerCheck } from
  "./personal-mcp-p1-selected-owner";
import { personalMcpP1AuthenticatedLoopbackFetch } from
  "./personal-mcp-p1-loopback-fetch";
import { isPersonalMcpP1WebsiteConfigured } from
  "./personal-mcp-p1-website-configuration";
import { isCodexMirrorBuildEnabled, isSignedP1SetupContractEnabled,
  resolvePersonalMcpP1RuntimeEnvironment } from
  "./personal-mcp-p1-release-config";
import { resolveDesktopAuth0RuntimeEnvironment, resolveDesktopFriendsCoordinationOrigin } from
  "./auth0-public-release-config";
import { createFriendsPartiesSessionStorage } from "./friends-parties-session-storage";
import { resolvePersonalMcpP1LocalAvailability } from
  "./personal-mcp-p1-availability";
import { CivilizationRoutesKeyStore, validCivilizationRoutesKey } from "./civilization-routes-key-store";
import { CivilizationMapsBrowserKeyStore, validCivilizationMapsBrowserKey } from "./civilization-maps-browser-key-store";
import { DesktopQuitCoordinator } from "./desktop-quit-coordinator";
import { createDesktopHostedRoomConnection } from "./desktop-hosted-room-registration";
import { HostedRoomInterpreterEvaluationRunner } from
  "./hosted-room-interpreter-evaluation-runner";
import { DESKTOP_LIVE_CONNECTION_CHANNEL, DESKTOP_SOLAR_EDITORIAL_CHANNEL } from "./channels";
import { createSolarEditorialWorker } from "./solar-editorial-worker";
import { MessageCloudController, shouldThrottleRendererForMessageCloud } from "./message-cloud";
import { FriendPublisherTiming } from "./friend-publisher-timing";
import { CodexConversationReader, codexMirrorTaskFromOwnerGrant, findInstalledCodexDesktopBinary,
  isRetryableCodexMirrorReadFailure } from "./codex-conversation-reader";
import { CodexStreamReadGrants, isCodexStreamRoomId } from "./codex-stream-read-grants";
import { discordStreamSourceRef } from "../../../shared/discord-stream-selection";
declare const __CASIMIR_PRIVATE_LOCAL_MVP__: boolean;
declare const __CASIMIR_DESKTOP_RELEASE__: boolean;
declare const __CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE_CONFIG__: unknown;
import { rendererLoadDiagnosticLabel, type RendererLoadDiagnostic } from "./renderer-load-diagnostic";
import { createSolarObservationOwnerGuard, createSolarObservationSaver, isSolarObservationSaveSenderTrusted,
  parseSolarObservationSaveAccount, solarObservationDialogDestination } from "./solar-observation-save";
import { createSolarRobImageEndpointSaver, createSolarRobPfssViewSaver } from "./solar-rob-pfss-view-save";
import { roomServiceNavigationUrl } from "../../../shared/helix-room-service-navigation";
import { createPrivateEnvironmentAppOwner, readPrivateEnvironmentAccount, readPrivateEnvironmentPolicy } from "./environment-private-app";
import type { PrivateEnvironmentDesktopOwner } from "./environment-private-desktop-owner";
import { PrivateEnvironmentLifecycle } from "./environment-private-lifecycle";
import { createPrivateClockIpcHandlers } from "./environment-private-clock-ipc";
import { createPrivateClockBrokerHandler, type PrivateClockBrokerHandler } from "./environment-private-clock-broker";
import { PrivateClockMcpPermission } from "./environment-private-clock-permission";
import { createPrivateRemovalIpcHandlers } from "./environment-private-removal-ipc";
import { NativeReviewedConnectorImport } from "./reviewed-connector-import";
import { createReviewedConnectorImportIpc } from "./reviewed-connector-import-ipc";
import { DESKTOP_REVIEWED_CONNECTOR_IMPORT_STATE_CHANNEL, DESKTOP_REVIEWED_CONNECTOR_IMPORT_CHANNEL,
  DESKTOP_REVIEWED_CONNECTOR_REMOVE_CHANNEL, DESKTOP_REVIEWED_CONNECTOR_IMPORT_INVALIDATE_CHANNEL } from "./channels";
import {
  spawn,
  type ChildProcessByStdio,
} from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { RESPONSES_ACTION_PILOT_MODEL } from "../../../shared/helix-responses-action-provider-request";
import { isApprovedResponsesActionRequester, responsesActionRequesterForProfile } from
  "../../../shared/helix-responses-action-requester";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { computeSetupContractPackageIdentity } from "./setup-contract-package-identity";
import type { InstalledPackageHashes } from "./signed-installed-package";
import { loadSignedInstalledPackageProof } from
  "./signed-installed-package-loader";
import { approvedContractResponsesSession } from "./setup-contract-responses-authorization";
import { approvedContractDiscordSource, filterCurrentContractDiscordGrants } from
  "./setup-contract-discord-authorization";
import { claimSetupContractResponsesGrant } from "./setup-contract-responses-grant-ledger";
import { openResponsesContinuationLedger, stopResponsesContinuationLedgers } from
  "./setup-contract-responses-continuation-ledger";
import { eligibleFullHarnessContinuation, readSetupContractAutoResumeStopAt,
  setupContractTunnelResumeStep, stopSetupContractAutoResume } from "./setup-contract-auto-resume";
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
  DESKTOP_SOLAR_ROB_PFSS_VIEW_SAVE_CHANNEL,
  DESKTOP_SOLAR_ROB_IMAGE_ENDPOINT_SAVE_CHANNEL,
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
  DESKTOP_PERSONAL_MCP_DEVICE_REGISTRATION_CHANNEL,
  DESKTOP_PERSONAL_MCP_P1_CONNECTION_CHANNEL,
  DESKTOP_PERSONAL_MCP_P1_COMPLETION_CHANNEL,
  DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_STATUS_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_TEXT_TURN_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_AGENT_PROBE_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL,
  DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL,
  DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL,
  DESKTOP_DISCORD_ISOLATED_TRANSCRIPTION_CHANNEL,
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
  DESKTOP_MINECRAFT_INTEGRATED_WORLD_STATE_CHANNEL,
  DESKTOP_MINECRAFT_INTEGRATED_WORLD_SELECT_CHANNEL,
  DESKTOP_MINECRAFT_INTEGRATED_WORLD_CLEAR_CHANNEL,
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
  DESKTOP_FRIEND_PUBLISHER_TIMING_CHANNEL,
  DESKTOP_DISCORD_PERSONAL_STREAM_CHANNEL,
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
import { DesktopUpdateController, getDesktopUpdatePublisher } from "./updater";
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
import { desktopAuth0AuthorizationPurpose, desktopAuth0CompletionPurpose } from "./auth0-authorization-purpose";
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
import { loadOrCreateDesktopProgramOAuthKey } from "./program-oauth-key";
import {
  startDesktopProviderCredentialBroker,
  type DesktopProviderCredentialBroker,
} from "./provider-credential-broker";
import {
  startDesktopFriendsPartiesCoordinationBroker,
  type DesktopFriendsPartiesCoordinationBroker,
} from "./friends-parties-coordination-broker";
import {
  isDesktopSetupContractTunnelReadAllowed,
  isDesktopSetupContractResponsesReadAllowed,
  isDesktopSetupContractResponsesApplyAllowed,
  isDesktopSetupContractCodexGrantsReadAllowed,
  isDesktopSetupContractDiscordDestinationsReadAllowed,
  isDesktopSetupContractDiscordStreamReadAllowed,
  isDesktopPersonalWorkstationPresentationAllowed,
  isDesktopWorkstationPresentationAllowed,
  startDesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBrokerRequest,
  type DesktopWorkstationPresentRequest,
} from "./mcp-tunnel-transition-broker";
import {
  autoStartReadOnlyAfterAccountRestore,
  DESKTOP_MCP_TRANSITION_RESPONSE_DRAIN_MS,
  executeDesktopMcpTunnelTransitionNow,
  restoreDesktopMcpTunnelReadOnly,
  startDesktopMcpTunnelForUserSession,
} from "./mcp-tunnel-transition-executor";
import {
  ensureDelegatedActiveDesktopAccount,
  parseActiveDesktopAccount,
  resolveActiveDesktopAccountFromCookie,
  resolveTunnelStatusAccount,
  sameActiveDesktopAccountSession,
  type ActiveDesktopAccount,
} from "./active-account-session";
import {
  desktopPersonalMcpInstallationId, loadOrCreateDesktopDeviceIdentity,
} from "./device-identity";
import { isAllowedDesktopRobinhoodAuthorizationUrl } from
  "./robinhood-oauth";
import {
  clearDesktopMinecraftRunProfile,
  inspectDesktopMinecraftRunProfile,
  saveDesktopMinecraftRunProfile,
  saveDesktopMinecraftPlayerGameDirectory,
} from "./minecraft-run-profile";
import {
  clearDesktopMinecraftIntegratedWorld,
  inspectDesktopMinecraftIntegratedWorld,
  saveDesktopMinecraftIntegratedWorld,
} from "./minecraft-integrated-world";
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

const desktopReleaseBuild = typeof __CASIMIR_DESKTOP_RELEASE__ !== "undefined" &&
  __CASIMIR_DESKTOP_RELEASE__ === true;
const desktopAuth0Environment = resolveDesktopAuth0RuntimeEnvironment({
  releaseBuild: desktopReleaseBuild,
  processEnv: process.env,
});
const personalP1Environment = resolvePersonalMcpP1RuntimeEnvironment({
  releaseBuild: desktopReleaseBuild,
  compiledConfig:
    typeof __CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE_CONFIG__ !== "undefined"
      ? __CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE_CONFIG__ : null,
  processEnv: desktopAuth0Environment,
});

const DESKTOP_SESSION_HEADER = "X-Casimir-Desktop-Session";
const SERVICE_HEAP_LIMIT_MB = 1_024;
const SERVICE_READY_TIMEOUT_MS = 90_000;
const SERVICE_READY_POLL_MS = 250;
const SERVICE_READY_REQUEST_TIMEOUT_MS = 1_500;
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
  localMusicBroker: Awaited<ReturnType<typeof startMusicBroker>>;
  musicWorkerPath: string;
  personalMcpServiceEpoch: string;
  setupContractPackageIdentity?: InstalledPackageHashes;
  signedSetupContractPackageVersion?: string | null;
};

let desktopRuntime: DesktopRuntime | null = null;
let localMusicDesktop: ReturnType<typeof createMusicDesktop> | null = null;
let streamGrantsForSetupRead: CodexStreamReadGrants | null = null;
let mcpTunnelController: DesktopMcpTunnelController | null = null;
let mcpTunnelScopeRouter: DesktopMcpTunnelScopeRouter | null = null;
let mcpTunnelRecoverySupervisor: DesktopMcpTunnelRecoverySupervisor | null = null;
let mainWindow: BrowserWindow | null = null;
let texturePackOverlayController: RealtimeTexturePackOverlayController | null = null;
let environmentMissionHudController: EnvironmentMissionHudController | null = null;
let stopEnvironmentMissionHud: (() => void) | null = null;
let messageCloudController: MessageCloudController | null = null;
let stopMessageCloud: ((reason?: string) => void) | null = null;
let stopFriendPublisherTiming: (() => void) | null = null;
let mcpFullLeaseTimer: NodeJS.Timeout | null = null;
let mcpTransitionGeneration = 0;
let mcpBootstrapGeneration = 0;
let quitting = false;
let privateEnvironmentOwner: PrivateEnvironmentDesktopOwner<Session> | undefined;
let reviewedConnectorImportOwner: NativeReviewedConnectorImport<Session> | undefined;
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
    { run: async () => { await localMusicDesktop?.service.revoke(); return true; },
      failureCode: "local_music_quit_cleanup_unconfirmed" },
    { run: async () => { await privateEnvironmentOwner?.close(); return true; },
      failureCode: "private_environment_quit_cleanup_unconfirmed" },
    { run: async () => !desktopRuntime || desktopRuntime.liveConnectionStore.closeAllConversations(),
      failureCode: "managed_conversation_quit_cleanup_unconfirmed" },
    { run: async () => hostedRoomEvaluationRunner.closeRetainedConversations(profileId =>
      desktopRuntime?.liveConnectionStore.keyForProfile(profileId, true) ?? null),
      failureCode: "hosted_room_interpreter_quit_cleanup_unconfirmed" },
  ],
  recordFailure: (code) => {
    if (desktopRuntime) appendStartupJournal(desktopRuntime.startupJournal, "host", code, desktopRuntime.secret);
  },
});
let pendingAuth0Callback: string | null = null;
let activeAuth0LoopbackCallback: Auth0LoopbackCallbackLease | null = null;
let activeAuth0ProfileCallback: Auth0LoopbackCallbackLease | null = null;
let activePersonalMcpDeviceRegistration:
  PersonalMcpDeviceRegistrationLoopbackLease | null = null;
let activePersonalMcpP1Approval: PersonalMcpP1ApprovalLoopbackLease | null = null;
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

const explicitUserDataPath = resolveDesktopUserDataOverride(
  app.commandLine.getSwitchValue("user-data-dir"),
);
const updateProfileSelection = selectDesktopUpdateProfile({
    appDataPath: app.getPath("appData"),
    currentVersion: app.getVersion(),
    updatedLaunch: app.isPackaged &&
      !(typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__) &&
      app.commandLine.hasSwitch("updated"),
    explicitProfilePath: explicitUserDataPath,
  });
const configuredUserDataPath = updateProfileSelection.path;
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
): { version: string; executableSha256: string; executableContentSha256?: string; executableLength?: number; binaryPath: string } => {
  const source = app.isPackaged
    ? path.join(runtimeRoot, "runtime-manifest.json")
    : path.join(resolveDesktopRoot(), "tunnel-client.v1.json");
  const manifest = JSON.parse(readFileSync(source, "utf8")) as {
    version?: unknown;
    executableSha256?: unknown;
    executableContentSha256?: unknown;
    executableLength?: unknown;
    tunnelClient?: { version?: unknown; executableSha256?: unknown; executableContentSha256?: unknown; executableLength?: unknown };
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
    executableContentSha256: app.isPackaged &&
      typeof receipt.executableContentSha256 === "string" &&
      /^[a-f0-9]{64}$/u.test(receipt.executableContentSha256)
        ? receipt.executableContentSha256 : undefined,
    executableLength: app.isPackaged && Number.isSafeInteger(receipt.executableLength) &&
      (receipt.executableLength as number) > 0
        ? receipt.executableLength as number : undefined,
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

const accountIdentityCallsites = new Map<string, number>();
let accountIdentityCallsiteNextReport = Date.now() + 5_000;
const resolveActiveDesktopAccount = async (
  runtime: DesktopRuntime,
  rendererSession: Session,
  signal?: AbortSignal,
): Promise<ActiveDesktopAccount> => {
  if (process.env.CASIMIR_LOCAL_ACCOUNT_CALLSITE_DIAGNOSTIC === "1") {
    // Local-only diagnosis: record call sites and counts, never account data.
    const callsite = new Error().stack?.split("\n")[2]?.trim() ?? "unknown";
    const now = Date.now();
    accountIdentityCallsites.set(callsite, (accountIdentityCallsites.get(callsite) ?? 0) + 1);
    if (now >= accountIdentityCallsiteNextReport) {
      try {
        const file = path.join(app.getPath("userData"), "logs", "desktop-account-callsite.log");
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify({ at: new Date(now).toISOString(),
          counts: [...accountIdentityCallsites] }) + "\n", { flag: "a", mode: 0o600 });
      } catch { /* A diagnostic cannot affect account admission. */ }
      accountIdentityCallsites.clear();
      accountIdentityCallsiteNextReport = now + 5_000;
    }
  }
  return resolveActiveDesktopAccountFromCookie({
    readSessionCookies: () => rendererSession.cookies.get({
      url: runtime.origin,
      name: "helix_session",
    }),
    readNativeIdentity: (sessionId) => personalMcpP1AuthenticatedLoopbackFetch(
      new URL("/api/account/session/native-identity", runtime.origin), sessionId, {
        method: "GET",
        cache: "no-store",
        credentials: "include",
        signal,
        headers: { Accept: "application/json" },
      }, runtime.secret),
  });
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

const verifiedSelectedScopePrivateUpdate = async (body: unknown): Promise<boolean> => {
  if (!body || typeof body !== "object" ||
      !("selected_scope_continuation" in body) ||
      !(body as { selected_scope_continuation?: unknown }).selected_scope_continuation ||
      !app.isPackaged || desktopReleaseBuild ||
      typeof __CASIMIR_PRIVATE_LOCAL_MVP__ === "undefined" ||
      !__CASIMIR_PRIVATE_LOCAL_MVP__ ||
      personalP1Environment.CASIMIR_PRIVATE_SETUP_CONTRACT !== "1")
    return false;
  const context = resolvePrivateDevUpdateContext(process.execPath, true);
  const channel = await readPrivateDevUpdateState(context);
  return ["idle", "ready"].includes(channel.phase) && channel.profileSelected &&
    channel.runningBuild !== null && channel.selectedBuild === channel.runningBuild;
};

const startDesktopService = async (): Promise<DesktopRuntime> => {
  const runtimeRoot = resolveRuntimeRoot();
  const serverEntry = resolveServerEntry(runtimeRoot);
  const privateSetupContractEnabled =
    app.isPackaged &&
    typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" &&
    __CASIMIR_PRIVATE_LOCAL_MVP__ &&
    personalP1Environment.CASIMIR_PRIVATE_SETUP_CONTRACT === "1";
  const signedP1SetupContractEnabled = isSignedP1SetupContractEnabled({
    releaseBuild: desktopReleaseBuild, packagedBuild: app.isPackaged,
    environment: personalP1Environment,
  });
  const setupContractEnabled = privateSetupContractEnabled ||
    signedP1SetupContractEnabled;
  if (!existsSync(serverEntry)) {
    throw new Error(
      `Missing desktop runtime at ${serverEntry}. Build the root server before launching the native host.`,
    );
  }

  const userDataPath = app.getPath("userData");
  const programOAuthKey = setupContractEnabled
    ? loadOrCreateDesktopProgramOAuthKey({ userDataPath, storage: safeStorage }) : null;
  const deviceIdentity = loadOrCreateDesktopDeviceIdentity({ userDataPath });
  const personalMcpInstallationId = desktopPersonalMcpInstallationId(deviceIdentity.deviceId);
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
      validateContractResponsesGrant: async (requestId, ownerSessionId) => {
        const runtime = desktopRuntime;
        const ownerWindow = mainWindow;
        if (!runtime?.setupContractPackageIdentity || !ownerWindow ||
            ownerWindow.isDestroyed() || quitting ||
            !isTrustedRendererUrl(ownerWindow.webContents.getURL(), runtime.origin))
          return false;
        try {
          const ownerSession = ownerWindow.webContents.session;
          const account = await resolveActiveDesktopAccount(runtime, ownerSession,
            AbortSignal.timeout(5_000));
          if (account.sessionId !== ownerSessionId ||
              ownerWindow !== mainWindow || ownerWindow.isDestroyed()) return false;
          if (account.accountType === "developer" &&
              (mcpTunnelController?.getState().scope !== "full_helix_agent" ||
               !mcpTunnelController?.getState().ready)) return false;
          const result = await ownerSession.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            });
          if (!result.ok) return false;
          const body = await result.json();
          const current = approvedContractResponsesSession({
            body, requestId,
            profileRef: account.profileId, deviceRef: deviceIdentity.deviceId,
            executableSha256: runtime.setupContractPackageIdentity.executableSha256,
            packageSha256: runtime.setupContractPackageIdentity.packageSha256,
            nowMs: Date.now(),
            expectedConnectionKind: account.accountType === "user"
              ? "personal_stdio" : "developer_tunnel",
            verifiedPrivateUpdate: account.accountType === "developer" &&
              await verifiedSelectedScopePrivateUpdate(body),
            verifiedSignedUpdate: account.accountType === "user" &&
              Boolean(runtime.signedSetupContractPackageVersion),
          });
          if (current?.requestId !== requestId || ownerWindow !== mainWindow ||
              ownerWindow.isDestroyed() || ownerWindow.webContents.session !== ownerSession)
            return false;
          const stillActive = await resolveActiveDesktopAccount(runtime, ownerSession,
            AbortSignal.timeout(5_000));
          return stillActive.sessionId === ownerSessionId &&
            stillActive.profileId === account.profileId &&
            ownerWindow === mainWindow && !ownerWindow.isDestroyed();
        } catch { return false; }
      },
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
            if (account.accountType === "developer" &&
                (!currentTunnel?.ready || currentTunnel.scope !== "full_helix_agent")) return null;
          }
          const admittedRequester = requesterRef === `requester:realtime:${sessionHash}` ||
            isApprovedResponsesActionRequester({ requesterRef,
              profileId: account.profileId, currentSessionId: account.sessionId,
              approvedOwnerSessionId });
          if (!admittedRequester || mainWindow !== ownerWindow || ownerWindow.isDestroyed() ||
              !isTrustedRendererUrl(ownerWindow.webContents.getURL(), desktopRuntime.origin)) return null;
          return liveConnectionStore.keyForProfile(account.profileId,
            account.accountType === "developer");
        } catch { return null; }
      },
    });
  const coordinationOrigin = resolveDesktopFriendsCoordinationOrigin(desktopAuth0Environment);
  const friendsPartiesCoordinationBroker = coordinationOrigin
    ? await startDesktopFriendsPartiesCoordinationBroker({
        remoteOrigin: coordinationOrigin,
        sessionStorage: createFriendsPartiesSessionStorage({ userDataPath, storage: safeStorage }),
        verifyTaskAccount: async (profileId, sessionId) => {
          const ownerWindow = mainWindow;
          if (!desktopRuntime || !ownerWindow || ownerWindow.isDestroyed()) return null;
          try {
            const current = await resolveActiveDesktopAccount(desktopRuntime, ownerWindow.webContents.session);
            return mainWindow === ownerWindow && !ownerWindow.isDestroyed() && current.profileId === profileId && current.sessionId === sessionId
              ? `desktop:${createHash("sha256").update(deviceIdentity.deviceId).digest("hex")}` : null;
          } catch { return null; }
        },
      }).catch(async (error) => {
        await providerCredentialBroker.close();
        throw error;
      })
    : null;
  const startupJournal = createStartupJournal(userDataPath);
  const helixAskDiagnosticJournal = createHelixAskDiagnosticJournal(
    path.join(path.dirname(startupJournal.filePath), "desktop-helix-ask-diagnostic.log"),
  );
  const environmentActionTimingJournal = createEnvironmentActionTimingJournal(
    path.join(path.dirname(startupJournal.filePath), "desktop-environment-action-timing.log"),
  );
  const readyReceiptPath = resolveReadyReceiptPath(userDataPath);
  const preferredPort = readPreferredDesktopPort(userDataPath);
  clearReadyReceipt(readyReceiptPath);
  const port = await reserveDesktopLoopbackPort(preferredPort ?? 1522);
  const origin = `http://127.0.0.1:${port}`;
  const secret = randomBytes(32).toString("base64url");
  const personalMcpServiceEpoch = randomBytes(32).toString("base64url");
  const routesConfigSecret = randomBytes(32).toString("base64url");
  const presentWorkstation = async (
    request: Pick<DesktopWorkstationPresentRequest, "panelId" | "targetId" | "controlId">,
    runtime: DesktopRuntime,
    window: BrowserWindow,
  ): Promise<{ presentReceiptRef: string }> => {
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
          : request.targetId === "full-harness-trust"
            ? "Review and choose whether to trust this installed device for short Full Harness tunnel leases."
            : "Review the highlighted panel. CasimirBot will not activate it for you.",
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
      targetUrl.searchParams.set("native_presentation", "reasoning-binding");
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
  };
  const localMusicBroker = await startMusicBroker(async request => {
    if (!localMusicDesktop || quitting) throw Error("native_audio_unavailable");
    return localMusicDesktop.remote(request);
  });
  app.once("before-quit", () => { void localMusicDesktop?.service.revoke(); void localMusicBroker.close(); });
  const mcpTransitionBroker = await startDesktopMcpTunnelTransitionBroker({
      onSetupContractTunnelRead: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const controller = mcpTunnelController;
        if (!runtime || !window || window.isDestroyed() || quitting || !controller ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) {
          throw new Error("setup_tunnel_read_unavailable");
        }
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000));
        if (window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) ||
            !isDesktopSetupContractTunnelReadAllowed(
              account, deviceIdentity.deviceId, request)) {
          throw new Error("setup_tunnel_read_owner_mismatch");
        }
        const state = controller.getStateForAccount(account);
        return { scope: state.scope, status: state.status, ready: state.ready };
      } : undefined,
      onSetupContractResponsesRead: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        if (!runtime || !window || window.isDestroyed() || quitting ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) {
          throw new Error("setup_responses_read_unavailable");
        }
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000));
        let personalOwnerSessionId: string | null = null;
        if (account.accountType === "user") {
          const response = await rendererSession.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            });
          if (!response.ok) throw new Error("setup_responses_read_personal_owner_required");
          const contractBody = await response.json();
          personalOwnerSessionId = typeof contractBody?.owner_session_ref === "string"
            ? contractBody.owner_session_ref : null;
        }
        if (window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) ||
            !isDesktopSetupContractResponsesReadAllowed(
              account, deviceIdentity.deviceId, request,
              personalOwnerSessionId)) {
          throw new Error("setup_responses_read_owner_mismatch");
        }
        const state = providerCredentialBroker.responsesActionSessionState(
          responsesActionRequesterForProfile(account.profileId), account.sessionId);
        const providerConfigured =
          await providerCredentialBroker.responsesActionProviderKeyAvailable(
            responsesActionRequesterForProfile(account.profileId), account.sessionId);
        return { status: state.active ? "active" as const : "inactive" as const,
          profileRef: account.profileId, allowanceKind: state.kind,
          providerConfigured, ...state };
      } : undefined,
      onSetupContractCodexGrantsRead: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const streamGrants = streamGrantsForSetupRead;
        if (!runtime || !window || !streamGrants || window.isDestroyed() || quitting ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) {
          throw new Error("setup_codex_grants_read_unavailable");
        }
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000));
        let contractBody: unknown = null;
        let personalOwnerSessionId: string | null = null;
        if (account.accountType === "user") {
          const response = await rendererSession.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            });
          if (!response.ok) throw new Error("setup_codex_grants_personal_owner_required");
          contractBody = await response.json();
          personalOwnerSessionId = typeof (contractBody as { owner_session_ref?: unknown })
            ?.owner_session_ref === "string"
            ? (contractBody as { owner_session_ref: string }).owner_session_ref : null;
        }
        if (window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) ||
            !isDesktopSetupContractCodexGrantsReadAllowed(
              account, deviceIdentity.deviceId, request,
              personalOwnerSessionId)) {
          throw new Error("setup_codex_grants_read_owner_mismatch");
        }
        const localGrants = streamGrants.list(account.profileId);
        const tunnel = mcpTunnelController?.getState();
        const nativeReady = account.accountType === "user" ||
          tunnel?.ready === true && tunnel.scope === "full_helix_agent";
        if (localGrants.some(grant => grant.contractRequestId) &&
            runtime.setupContractPackageIdentity && nativeReady &&
            account.accountType === "developer") {
          const response = await rendererSession.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            }).catch(() => null);
          if (response?.ok) contractBody = await response.json().catch(() => null);
        }
        const currentGrants = filterCurrentContractDiscordGrants(localGrants, {
          body: contractBody, profileRef: account.profileId,
          deviceRef: deviceIdentity.deviceId,
          executableSha256: runtime.setupContractPackageIdentity?.executableSha256 ?? "",
          packageSha256: runtime.setupContractPackageIdentity?.packageSha256 ?? "",
          nowMs: Date.now(), nativeReady,
          expectedConnectionKind: account.accountType === "user"
            ? "personal_stdio" : "developer_tunnel",
          verifiedPrivateUpdate: account.accountType === "developer" &&
            await verifiedSelectedScopePrivateUpdate(contractBody),
          verifiedSignedUpdate: account.accountType === "user" &&
            Boolean(runtime.signedSetupContractPackageVersion),
        });
        return { profileRef: account.profileId, deviceRef: streamGrants.deviceRef,
          grants: currentGrants.map(grant => ({ sourceRef: grant.sourceRef })) };
      } : undefined,
      onSetupContractDiscordDestinationsRead: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        let stage = "preflight";
        try {
        if (!runtime || !window || window.isDestroyed() || quitting ||
            personalP1Environment.CASIMIR_DISCORD_PERSONAL_STREAM_NATIVE !== "1" ||
            personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1" ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          throw new Error("setup_discord_destinations_read_unavailable");
        const rendererSession = window.webContents.session;
        stage = "selected_account";
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000));
        stage = "owner_and_contract_read";
        const [sessionResponse, contractResponse] = await Promise.all([
          personalMcpP1AuthenticatedLoopbackFetch(new URL(
            "/api/account/session/native-identity", runtime.origin), account.sessionId, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(5_000),
          }, runtime.secret),
          personalMcpP1AuthenticatedLoopbackFetch(new URL(
            "/api/desktop/setup-contract/requests", runtime.origin), account.sessionId, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json", Origin: runtime.origin },
            signal: AbortSignal.timeout(5_000),
          }, runtime.secret),
        ]);
        const owner = sessionResponse.ok ? parsePersonalMcpRegistrationAccount(
          await sessionResponse.json().catch(() => null)) : null;
        const contract = contractResponse.ok
          ? await contractResponse.json().catch(() => null) : null;
        const ownerSessionId = typeof contract?.owner_session_ref === "string"
          ? contract.owner_session_ref : null;
        stage = "owner_binding";
        if (!owner || owner.profileId !== account.profileId ||
            !isDesktopSetupContractDiscordDestinationsReadAllowed(
              account, deviceIdentity.deviceId, request, ownerSessionId) ||
            window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          throw new Error("setup_discord_destinations_read_owner_mismatch");
        const context = { profileId: owner.profileId,
          auth0Subject: owner.auth0Subject,
          installationId: desktopPersonalMcpInstallationId(deviceIdentity.deviceId),
          deviceId: deviceIdentity.deviceId };
        const assertOwner = createPersonalMcpP1SelectedOwnerCheck({
          expected: owner, serviceOrigin: runtime.origin,
          fetchAccount: (url, options) => personalMcpP1AuthenticatedLoopbackFetch(
            new URL(String(url)), owner.sessionId, options, runtime.secret),
          isOwnerWindowCurrent: () => !quitting && !window.isDestroyed() &&
            mainWindow === window && window.webContents.session === rendererSession &&
            isTrustedRendererUrl(window.webContents.getURL(), runtime.origin),
        });
        const assertDevice = createPersonalMcpP1NativeContextReader({
          ...context, sessionId: owner.sessionId,
          serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
          serviceEpoch: runtime.personalMcpServiceEpoch,
        });
        const send = createDiscordPersonalStreamClient({ context,
          keyStore: new PersonalMcpInstallationKeyStore(context),
          assertOwner, assertDevice: async () => { await assertDevice(); },
          hasLocalGrant: () => false,
        });
        stage = "signed_domain_list";
        const response = await send({ session_id: null, operation: { kind: "list" } });
        const result = response.result as { destinations?: unknown } | undefined;
        if (!Array.isArray(result?.destinations))
          throw new Error("setup_discord_destinations_read_invalid_result");
        const destinations = result.destinations.map((item: unknown) => {
          if (!item || typeof item !== "object" || Array.isArray(item))
            throw new Error("setup_discord_destinations_read_invalid_result");
          const row = item as Record<string, unknown>;
          if (typeof row.session_id !== "string" ||
              typeof row.guild_id !== "string" ||
              typeof row.channel_id !== "string")
            throw new Error("setup_discord_destinations_read_invalid_result");
          return { sessionId: row.session_id, guildId: row.guild_id,
            channelId: row.channel_id };
        });
        return { profileRef: owner.profileId,
          deviceRef: `desktop:${createHash("sha256")
            .update(deviceIdentity.deviceId).digest("hex")}`,
          destinations };
        } catch {
          if (runtime) appendStartupJournal(runtime.startupJournal, "host",
            `personal Discord destination read failed at ${stage}`, runtime.secret);
          throw new Error("setup_discord_destinations_read_denied");
        }
      } : undefined,
      onSetupContractDiscordStreamRead: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        if (!runtime || !window || window.isDestroyed() || quitting ||
            personalP1Environment.CASIMIR_DISCORD_PERSONAL_STREAM_NATIVE !== "1" ||
            personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1" ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          throw new Error("setup_discord_stream_read_unavailable");
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000));
        const [sessionResponse, contractResponse] = await Promise.all([
          personalMcpP1AuthenticatedLoopbackFetch(new URL(
            "/api/account/session/native-identity", runtime.origin), account.sessionId, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5_000),
          }, runtime.secret),
          personalMcpP1AuthenticatedLoopbackFetch(new URL(
            "/api/desktop/setup-contract/requests", runtime.origin), account.sessionId, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json", Origin: runtime.origin },
            signal: AbortSignal.timeout(5_000),
          }, runtime.secret),
        ]);
        const owner = sessionResponse.ok ? parsePersonalMcpRegistrationAccount(
          await sessionResponse.json().catch(() => null)) : null;
        const contract = contractResponse.ok
          ? await contractResponse.json().catch(() => null) : null;
        const ownerSessionId = typeof contract?.owner_session_ref === "string"
          ? contract.owner_session_ref : null;
        if (!owner || owner.profileId !== account.profileId ||
            !isDesktopSetupContractDiscordStreamReadAllowed(
              account, deviceIdentity.deviceId, request, ownerSessionId) ||
            window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          throw new Error("setup_discord_stream_read_owner_mismatch");
        const context = { profileId: owner.profileId,
          auth0Subject: owner.auth0Subject,
          installationId: desktopPersonalMcpInstallationId(deviceIdentity.deviceId),
          deviceId: deviceIdentity.deviceId };
        const send = createDiscordPersonalStreamClient({ context,
          keyStore: new PersonalMcpInstallationKeyStore(context),
          assertOwner: createPersonalMcpP1SelectedOwnerCheck({
            expected: owner, serviceOrigin: runtime.origin,
            fetchAccount: (url, options) => personalMcpP1AuthenticatedLoopbackFetch(
              new URL(String(url)), owner.sessionId, options, runtime.secret),
            isOwnerWindowCurrent: () => !quitting && !window.isDestroyed() &&
              mainWindow === window && window.webContents.session === rendererSession &&
              isTrustedRendererUrl(window.webContents.getURL(), runtime.origin),
          }),
          assertDevice: async () => { await createPersonalMcpP1NativeContextReader({
            ...context, sessionId: owner.sessionId,
            serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
            serviceEpoch: runtime.personalMcpServiceEpoch,
          })(); },
          hasLocalGrant: () => false,
        });
        const response = await send({ session_id: request.sessionId,
          operation: { kind: "inspect" } });
        return response.result;
      } : undefined,
      onPersonalMcpVoiceControl: setupContractEnabled ? async request => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const markVoiceStage = (stage: string) => {
          if (!runtime) return;
          try {
            writeFileSync(path.join(path.dirname(runtime.startupJournal.filePath),
              "desktop-personal-voice-native-stage.log"),
              new Date().toISOString() + " " + stage + "\n", { mode: 0o600 });
          } catch { /* A diagnostic cannot interrupt authorization. */ }
        };
        markVoiceStage("entered");
        if (!runtime || !window || window.isDestroyed() || quitting ||
            personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1" ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          throw new Error("personal_mcp_voice_native_unavailable");
        markVoiceStage("native_guard_passed");
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(runtime,
          rendererSession, AbortSignal.timeout(5_000));
        markVoiceStage("account_resolved");
        const response = await personalMcpP1AuthenticatedLoopbackFetch(
          new URL("/api/account/session/native-identity", runtime.origin),
          account.sessionId, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(5_000),
          }, runtime.secret);
        const identityPayload = response.ok
          ? await response.json().catch(() => null) : null;
        const owner = response.ok
          ? parsePersonalMcpRegistrationAccount(identityPayload) : null;
        if (!owner) {
          const active = parseActiveDesktopAccount(identityPayload);
          const session = identityPayload && typeof identityPayload === "object"
            ? (identityPayload as { session?: unknown }).session : null;
          const data = session && typeof session === "object"
            ? session as { profile?: unknown; expires_at?: unknown } : null;
          const profile = data?.profile && typeof data.profile === "object"
            ? data.profile as Record<string, unknown> : null;
          const reason = !response.ok ? "http_denied" :
            !active ? "active_identity_invalid" :
            active.accountType !== "user" ? "account_type_invalid" :
            !profile ? "profile_missing" :
            profile.auth_mode !== "web_auth" ? "auth_mode_invalid" :
            profile.provider !== "external_oauth" ? "provider_invalid" :
            typeof profile.provider_subject !== "string" ? "subject_missing" :
            typeof profile.email_verified_at !== "string" ? "email_unverified" :
            typeof data?.expires_at !== "string" ? "expiry_missing" :
            Date.parse(data.expires_at) <= Date.now() ? "session_expired" :
            "identity_parse_invalid";
          markVoiceStage(reason);
        } else markVoiceStage("owner_resolved");
        const context = owner && { profileId: owner.profileId,
          auth0Subject: owner.auth0Subject,
          installationId: desktopPersonalMcpInstallationId(deviceIdentity.deviceId),
          deviceId: deviceIdentity.deviceId };
        if (!owner || !context || account.accountType !== "user" ||
            owner.profileId !== account.profileId ||
            request.profileId !== owner.profileId ||
            request.deviceId !== deviceIdentity.deviceId ||
            !/^personal_mcp_grant:[a-f0-9]{64}$/u.test(
              request.accountSessionId))
          throw new Error("personal_mcp_voice_owner_mismatch");
        markVoiceStage("owner_guard_passed");
        const currentWindow = () => !quitting && !window.isDestroyed() &&
          mainWindow === window && window.webContents.session === rendererSession &&
          isTrustedRendererUrl(window.webContents.getURL(), runtime.origin);
        const assertOwner = createPersonalMcpP1SelectedOwnerCheck({
          expected: owner, serviceOrigin: runtime.origin,
          fetchAccount: (url, options) => personalMcpP1AuthenticatedLoopbackFetch(
            new URL(String(url)), owner.sessionId, options, runtime.secret),
          isOwnerWindowCurrent: currentWindow,
        });
        const assertDevice = async () => {
          await createPersonalMcpP1NativeContextReader({
            ...context, sessionId: owner.sessionId,
            serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
            serviceEpoch: runtime.personalMcpServiceEpoch,
          })();
        };
        const assertContract = async (operation: typeof request.operation) => {
          if (operation.kind === "preflight" ||
              operation.kind === "discover") return;
          if (operation.kind === "status" || operation.kind === "leave") {
            if (operation.task_ref !== request.taskRef)
              throw new Error("personal_mcp_voice_task_mismatch");
            return;
          }
          const contractResponse = await personalMcpP1AuthenticatedLoopbackFetch(
            new URL("/api/desktop/setup-contract/requests", runtime.origin),
            owner.sessionId, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            }, runtime.secret);
          const body = contractResponse.ok
            ? await contractResponse.json().catch(() => null) : null;
          const identity = runtime.setupContractPackageIdentity;
          if (!identity || !isApprovedPersonalMcpVoiceInvite({ body,
            operation, accountSessionId: request.accountSessionId,
            profileRef: owner.profileId, deviceRef: deviceIdentity.deviceId,
            taskRef: request.taskRef,
            executableSha256: identity.executableSha256,
            packageSha256: identity.packageSha256, nowMs: Date.now(),
            verifiedSignedUpdate: Boolean(runtime.signedSetupContractPackageVersion),
          }))
            throw new Error("personal_mcp_voice_contract_changed");
        };
        const send = createPersonalMcpVoiceClient({ context,
          keyStore: new PersonalMcpInstallationKeyStore(context),
          assertOwner, assertDevice, assertContract,
          onDiagnostic: stage => {
            try {
              writeFileSync(path.join(path.dirname(runtime.startupJournal.filePath),
                "desktop-personal-voice-stage.log"),
                new Date().toISOString() + " " + stage + "\n", { mode: 0o600 });
            } catch { /* A diagnostic cannot interrupt authorization. */ }
          } });
        const result = await send(request.operation);
        markVoiceStage("client_returned");
        if (!currentWindow()) throw new Error("personal_mcp_voice_owner_changed");
        return result.result;
      } : undefined,
      onPersonalMcpProfileCheck: async (profileId) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const denied = (stage: string) => {
          if (runtime) {
            try {
              writeFileSync(path.join(path.dirname(runtime.startupJournal.filePath),
                "desktop-personal-profile-check-stage.log"),
                new Date().toISOString() + " " + stage + "\n", { mode: 0o600 });
            } catch { /* A diagnostic cannot affect admission. */ }
          }
          return false;
        };
        if (!runtime) return denied("runtime_missing");
        if (!window || window.isDestroyed()) return denied("window_missing");
        if (quitting) return denied("quitting");
        if (!isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          return denied("renderer_untrusted");
        const rendererSession = window.webContents.session;
        let account: ActiveDesktopAccount;
        try {
          account = await resolveActiveDesktopAccount(
            runtime, rendererSession, AbortSignal.timeout(8_000));
        } catch (error) {
          return denied(error instanceof Error && error.name === "TimeoutError"
            ? "identity_timeout" : "identity_unavailable");
        }
        if (window !== mainWindow || window.isDestroyed() || quitting)
          return denied("window_changed");
        if (window.webContents.session !== rendererSession)
          return denied("session_changed");
        if (!isTrustedRendererUrl(window.webContents.getURL(), runtime.origin))
          return denied("renderer_changed");
        if (account.baseAccountType !== "user") return denied("account_role_changed");
        if (account.profileId !== profileId) return denied("profile_mismatch");
        return true;
      },
      onPersonalMcpInstallationCheck: async (request) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        if (!runtime || !window || window.isDestroyed() || quitting ||
            request.deviceId !== deviceIdentity.deviceId ||
            request.installationId !== personalMcpInstallationId ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) return false;
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000),
        ).catch(() => null);
        return window === mainWindow && !window.isDestroyed() && !quitting &&
          window.webContents.session === rendererSession &&
          isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) &&
          account?.baseAccountType === "user" &&
          account.profileId === request.profileId &&
          account.sessionId === request.sessionId;
      },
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
          !isDesktopWorkstationPresentationAllowed(account.accountType, request)
        ) throw new Error("native_present_account_policy_revalidation_failed");
        return presentWorkstation(request, runtime, window);
      },
      onPersonalPresent: async (request) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        if (!runtime || !window || window.isDestroyed() || quitting ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) {
          throw new Error("personal_present_installation_mismatch");
        }
        const rendererSession = window.webContents.session;
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(5_000),
        );
        if (window !== mainWindow || window.isDestroyed() || quitting ||
            window.webContents.session !== rendererSession ||
            !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) ||
            !isDesktopPersonalWorkstationPresentationAllowed(account, {
              deviceId: deviceIdentity.deviceId,
              installationId: personalMcpInstallationId,
            }, request)) {
          throw new Error("personal_present_account_policy_revalidation_failed");
        }
        return presentWorkstation(request, runtime, window);
      },
      onTransition: async (request) => {
        const runtime = desktopRuntime;
        const window = mainWindow;
        const controller = mcpTunnelController;
        if (!runtime || !window || window.isDestroyed() || !controller) {
          throw new Error("native_transition_runtime_unavailable");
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
        if (account.sessionId !== request.accountSessionId ||
            (request.targetScope === "full_helix_agent" &&
              account.accountType !== "developer")) {
          throw new Error("native_transition_developer_revalidation_failed");
        }
        if (!controller.getStateForAccount(account).configured) {
          throw new Error("native_transition_tunnel_unconfigured");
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
  let setupContractPackageIdentity: DesktopRuntime["setupContractPackageIdentity"];
  let signedSetupContractPackageVersion: string | null = null;
  const setupContractPrivateUpdateContext = resolvePrivateDevUpdateContext(
    process.execPath, privateSetupContractEnabled);
  try {
    setupContractPackageIdentity = setupContractEnabled
      ? await computeSetupContractPackageIdentity({
          executablePath: process.execPath,
          appAsarPath: path.join(process.resourcesPath, "app.asar"),
          runtimeManifestPath: path.join(runtimeRoot, "runtime-manifest.json"),
        }) : undefined;
    if (signedP1SetupContractEnabled && setupContractPackageIdentity &&
        typeof __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__ === "string" &&
        typeof __CASIMIR_DESKTOP_BINARY_REPOSITORY__ === "string") {
      let publisher: string | null = null;
      try { publisher = getDesktopUpdatePublisher(readFileSync(
        path.join(process.resourcesPath, "app-update.yml"), "utf8")); }
      catch { /* A missing updater identity cannot certify this package. */ }
      if (publisher) {
        const proof = await loadSignedInstalledPackageProof({
          version: app.getVersion(),
          repository: __CASIMIR_DESKTOP_BINARY_REPOSITORY__,
          publisher,
          publicKeyPem: __CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY__,
          current: setupContractPackageIdentity,
          cacheRoot: path.join(app.getPath("userData"), "security",
            "desktop-release-attestations"),
        });
        if (proof?.executableSha256 ===
            setupContractPackageIdentity.executableSha256 &&
            proof.packageSha256 === setupContractPackageIdentity.packageSha256)
          signedSetupContractPackageVersion = proof.version;
      }
    }
    child = spawn(
      process.execPath,
      [`--max-old-space-size=${SERVICE_HEAP_LIMIT_MB}`, serverEntry],
      {
        cwd: runtimeRoot,
        env: {
          ...buildDesktopServiceEnvironment({
            processEnv: personalP1Environment,
            privateBuild: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" &&
              __CASIMIR_PRIVATE_LOCAL_MVP__,
            packagedBuild: app.isPackaged,
            signedP1SetupContract: signedP1SetupContractEnabled,
            setupContractExecutableSha256:
              setupContractPackageIdentity?.executableSha256,
            setupContractPackageSha256:
              setupContractPackageIdentity?.packageSha256,
            signedSetupContractPackageVersion,
            setupContractPrivateChannelRoot:
              setupContractPrivateUpdateContext?.desktopRoot,
            setupContractRunningBuild:
              setupContractPrivateUpdateContext?.runningBuild,
            programOAuthKey,
            userDataPath: app.getPath("userData"),
            serviceOrigin: origin,
            providerCredentialBroker,
            mcpTransitionBroker,
            friendsPartiesCoordinationBroker,
            deviceId: deviceIdentity.deviceId,
          }),
        ELECTRON_RUN_AS_NODE: "1",
        HELIX_LOCAL_MUSIC_BROKER_ORIGIN: localMusicBroker.origin,
        HELIX_LOCAL_MUSIC_BROKER_TOKEN: localMusicBroker.token,
        NODE_ENV: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? "development" : "production",
        ...(typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? {
          CASIMIR_LOCAL_HOSTED_MVP: "1",
          CASIMIR_LOCAL_CANVAS_PATH: path.join(app.getPath("userData"), "state", "reference-canvas.json"),
        } : {}),
        FAST_BOOT: "0",
        HOST: "127.0.0.1",
        PORT: String(port),
        CASIMIR_DESKTOP_HOST: "1",
        CASIMIR_PERSONAL_MCP_P1_CONTEXT:
          personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT === "1" ? "1" : "0",
        HELIX_PERSONAL_MCP_SERVICE_EPOCH: personalMcpServiceEpoch,
        // Keep each authenticated MCP discovery response below the tunnel's
        // practical transport budget without hiding any registered tools.
        HELIX_MCP_TOOL_LIST_PAGE_BYTES: "240000",
        // The registered native profile callback stays stable even when this
        // profile retains a different local-service origin for browser state.
        HELIX_ACCOUNT_AUTH0_REDIRECT_URI: "http://127.0.0.1:1522/api/auth/auth0/callback",
        CASIMIR_LOCAL_DEVELOPER_ACCESS_ENABLED: typeof __CASIMIR_LOCAL_DEVELOPER_ACCESS__ !== "undefined" && __CASIMIR_LOCAL_DEVELOPER_ACCESS__ ? "1" : "0",
        CASIMIR_LOCAL_DEVELOPER_NATIVE_PUBLIC_KEY: localDeveloperNativeKeys.publicKey,
        // Private developer packages can use the operator's installed Python
        // when no vetted frozen solar exporter was staged. Public packages
        // still fail closed instead of silently depending on a host runtime.
        SUNPY_EXPORTER_BIN: app.isPackaged
          ? (() => {
              const packaged = path.join(runtimeRoot, "bin", "solar-exporter", "solar-exporter.exe");
              const privateBuild = typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" &&
                __CASIMIR_PRIVATE_LOCAL_MVP__;
              return existsSync(packaged) || !privateBuild ? packaged : undefined;
            })()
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
    environmentActionTimingJournal.append("stdout", chunk);
    writeProcessDiagnostic(
      process.stdout,
      `[desktop-service] ${sanitizeServiceLog(chunk, secret)}`,
    );
  });
  child.stderr.on("data", (chunk: string) => {
    appendStartupJournal(startupJournal, "stderr", chunk, secret);
    helixAskDiagnosticJournal.append("stderr", chunk);
    environmentActionTimingJournal.append("stderr", chunk);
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
    personalMcpServiceEpoch,
    localMusicBroker,
    musicWorkerPath: app.isPackaged ? path.join(runtimeRoot, "tools", "local-music", "worker.py") :
      path.resolve(app.getAppPath(), "..", "..", "tools", "local-music", "worker.py"),
    setupContractPackageIdentity,
    signedSetupContractPackageVersion,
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
    const exitReceiptPath = recordUnexpectedServiceExit(startupJournal,
      { code, signal, pid: child.pid }, secret);
    dialog.showErrorBox(
      "CasimirBot service stopped",
      `The local service exited unexpectedly (code=${code ?? "none"}, signal=${signal ?? "none"}). Crash receipt: ${exitReceiptPath}`,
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
    authorizationPurpose?: "account_link" | "shared_live_rooms";
  }>,
): void => {
  const state = Object.freeze({
    schema: DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_SCHEMA,
    ok: completion.ok,
    ...(completion.error ? { error: completion.error } : {}),
    ...(completion.authorizationPurpose ? { authorization_purpose: completion.authorizationPurpose } : {}),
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
  launchedPurpose?: "account_link" | "shared_live_rooms" | null,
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
    const authorizationPurpose = desktopAuth0CompletionPurpose(body, launchedPurpose);
    if (!response.ok || body?.ok !== true) {
      appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "rejected");
      const error =
        typeof body?.error === "string" &&
        /^[a-z][a-z0-9_]{0,63}$/u.test(body.error)
          ? body.error
          : "account_link_failed";
      appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"),
        oauthRejectionDiagnosticEvent(error));
      publishAuth0AccountLinkCompletion({ ok: false, error, authorizationPurpose });
      return;
    }
    publishAuth0AccountLinkCompletion({ ok: true, authorizationPurpose });
    appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "completion_published");
  } catch {
    appendOAuthDiagnostic(path.join(path.dirname(runtime.startupJournal.filePath), "desktop-oauth-diagnostic.log"), "transport_failed");
    publishAuth0AccountLinkCompletion({
      ok: false,
      error: "callback_transport_failed",
      authorizationPurpose: launchedPurpose ?? undefined,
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
  const launchedPurpose = desktopAuth0AuthorizationPurpose(authorizationUrl);
  const generation = ++auth0LoopbackGeneration;
  await activeAuth0LoopbackCallback?.close();
  activeAuth0LoopbackCallback = null;
  const lease = await startAuth0LoopbackCallback({
    expectedState,
    onCallback: (callbackUrl) => completeDesktopAuth0Callback(runtime, callbackUrl, launchedPurpose),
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
  const musicDeviceId = loadOrCreateDesktopDeviceIdentity({ userDataPath: privateUserData }).deviceId;
  localMusicDesktop = createMusicDesktop({ userData: privateUserData, workerPath: runtime.musicWorkerPath,
    deviceId: musicDeviceId, installationId: desktopPersonalMcpInstallationId(musicDeviceId),
    window: () => mainWindow, trustedUrl: url => !quitting && isTrustedRendererUrl(url, runtime.origin),
    identity: async () => {
      if (!mainWindow || quitting) throw Error("sign_in_required");
      return resolveActiveDesktopAccount(runtime, mainWindow.webContents.session, AbortSignal.timeout(5000));
    },
    checkBinding: async (id, epoch) => {
      if (!mainWindow || quitting) return false;
      const account = await resolveActiveDesktopAccount(runtime, mainWindow.webContents.session, AbortSignal.timeout(5000));
      const response = await personalMcpP1AuthenticatedLoopbackFetch(new URL(
        `/api/account/session/agent-connections/reasoning-bindings/${encodeURIComponent(id)}`, runtime.origin),
        account.sessionId, { method: "GET", signal: AbortSignal.timeout(5000) }, runtime.secret);
      const body = await response.json().catch(() => null) as any;
      return response.ok && body?.binding?.status === "active" && body.binding.binding_epoch === epoch &&
        body.binding.authenticated_profile_ref === account.profileId;
    },
    select: async kind => {
      if (!mainWindow) return null;
      if (kind === "export") return (await dialog.showSaveDialog(mainWindow, {
        title: "Export local music", defaultPath: "mix.wav" })).filePath ?? null;
      const chosen = await dialog.showOpenDialog(mainWindow, {
        title: kind === "runtime" ? "Select the Music-AI folder containing ACE-Step-1.5" :
          kind === "storage" ? "Select an output location outside the model installation" :
          kind === "ffmpeg" ? "Select ffmpeg.exe" : kind === "separator_python" ? "Select Demucs Python executable" :
          kind === "separator_weights" ? "Select local Demucs model repository" : "Import audio locally",
        properties: ["runtime", "storage", "separator_weights"].includes(kind) ? ["openDirectory"] : ["openFile"],
      }); return chosen.filePaths[0] ?? null;
    },
    approve: async message => !!mainWindow && (await dialog.showMessageBox(mainWindow, {
      type: "question", title: "Authorize local music session", message,
      buttons: ["Cancel", "Allow this bounded session"], defaultId: 0, cancelId: 0 })).response === 1,
  });
  ipcMain.handle(DESKTOP_LOCAL_MUSIC_CHANNEL, (event, request: unknown, ...extra: unknown[]) =>
    extra.length ? { ok: false, error: "invalid_request" } : localMusicDesktop!.handle(event, request));
  let cappedVoiceBusy = false;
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
  const reviewedStarterDevice = loadOrCreateDesktopDeviceIdentity({ userDataPath: privateUserData }).deviceId;
  const reviewedStarterWindow = (session: Session) => {
    const owner = mainWindow;
    if (quitting || !owner || owner.isDestroyed() || owner.webContents.session !== session ||
        !isTrustedRendererUrl(owner.webContents.getURL(), runtime.origin)) throw Error("reviewed_import_owner_unavailable");
    return owner;
  };
  const reviewedStarter = reviewedConnectorImportOwner = new NativeReviewedConnectorImport<Session>({
    userDataPath: privateUserData, readDeviceId: () => reviewedStarterDevice,
    featureEnabled: () => !quitting && process.env.HELIX_LOCAL_REVIEWED_CONNECTOR_IMPORT === "1",
    readAccount: session => resolveActiveDesktopAccount(runtime, session, AbortSignal.timeout(5000)),
    selectArchive: async session => {
      const owner = reviewedStarterWindow(session);
      const selected = await dialog.showOpenDialog(owner, { title: "Choose the reviewed local starter archive",
        message: "Private prototype: only the fixed reviewed starter archive is accepted. Import leaves it stopped and grants no program access.",
        filters: [{ name: "Reviewed local archive", extensions: ["tgz"] }], properties: ["openFile", "dontAddToRecent"] });
      return !selected.canceled && selected.filePaths.length === 1 ? selected.filePaths[0] : null;
    },
    confirm: async (session, selection) => {
      const owner = reviewedStarterWindow(session), removing = selection.operation === "remove";
      const result = await dialog.showMessageBox(owner, { type: "question",
        title: removing ? "Remove reviewed local starter?" : "Import reviewed local starter?",
        message: `${removing ? "Remove" : "Import"} ${selection.packageId} ${selection.version}?`,
        detail: `Expected archive SHA-256: ${selection.artifactSha256}\n\n${removing
          ? "This removes its selected code and preserves your data and history. Changed or locked files are retained unselected."
          : "This private prototype stores only the fixed reviewed archive under the current account and device. It does not run code, register capabilities or grant program access."}`,
        buttons: ["Cancel", removing ? "Remove reviewed starter" : "Import and keep stopped"], defaultId: 0, cancelId: 0, noLink: true });
      return result.response === 1 && owner === reviewedStarterWindow(session);
    },
  });
  const reviewedStarterIpc = createReviewedConnectorImportIpc<Session>({
    mainSender: () => mainWindow?.webContents, isTrustedUrl: url => isTrustedRendererUrl(url, runtime.origin), owner: reviewedStarter,
  });
  ipcMain.handle(DESKTOP_REVIEWED_CONNECTOR_IMPORT_STATE_CHANNEL, reviewedStarterIpc.inspect);
  ipcMain.handle(DESKTOP_REVIEWED_CONNECTOR_IMPORT_CHANNEL, reviewedStarterIpc.import);
  ipcMain.handle(DESKTOP_REVIEWED_CONNECTOR_REMOVE_CHANNEL, reviewedStarterIpc.remove);
  ipcMain.handle(DESKTOP_REVIEWED_CONNECTOR_IMPORT_INVALIDATE_CHANNEL, reviewedStarterIpc.invalidate);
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
    readTrustedUsbGrantCandidates: async () => readDeveloperUsbGrantCandidates(),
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
  const solarEditorialWorker = createSolarEditorialWorker({
    mainSender: () => mainWindow?.webContents,
    trustedUrl: url => !quitting && isTrustedRendererUrl(url, runtime.origin),
    readAccount: async () => {
      if (!mainWindow || quitting) throw Error("sign_in_required");
      return resolveActiveDesktopAccount(runtime, mainWindow.webContents.session, AbortSignal.timeout(5000));
    },
    keyForProfile: profile => runtime.liveConnectionStore.keyForProfile(profile, true),
    approve: async message => {
      if (!mainWindow || quitting) return false;
      const approval = await dialog.showMessageBox(mainWindow, { type: "question",
        title: "Start the developer solar explanation pilot?", message,
        buttons: ["Cancel", "Authorize this bounded pilot"], defaultId: 0, cancelId: 0 });
      return approval.response === 1;
    },
  });
  ipcMain.handle(DESKTOP_SOLAR_EDITORIAL_CHANNEL, (event, request: unknown, ...extra: unknown[]) =>
    extra.length ? { ok: false, state: "stopped", analyzed: 0, code: "request_rejected" } : solarEditorialWorker.handle(event, request));
  app.once("before-quit", () => { void solarEditorialWorker.stop(); });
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
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    try { return { ok: true, ...runtime.civilizationMapsBrowserKeyStore.read(account.profileId, account.accountType) }; }
    catch { return { ok: false, code: "storage_unavailable" }; }
  });
  const markContractResponsesApplyStage = (stage: string) => {
    try {
      writeFileSync(path.join(path.dirname(runtime.startupJournal.filePath),
        "desktop-contract-responses-stage.log"),
        `${new Date().toISOString()} ${stage}\n`, { mode: 0o600 });
    } catch { /* A fixed diagnostic cannot affect authorization. */ }
  };
  const responsesNotReady = (stage: string) => {
    markContractResponsesApplyStage(stage);
    return { status: "not_ready" as const };
  };
  const approveContractResponses = async (
    requestId: string, owner: BrowserWindow,
    account: Awaited<ReturnType<typeof resolveActiveDesktopAccount>>,
  ) => {
    const ownerSession = owner.webContents.session;
    const requesterRef = responsesActionRequesterForProfile(account.profileId);
    const tunnel = tunnelController.getState();
    const developerReady = account.accountType !== "developer" ||
      (tunnel.ready && tunnel.scope === "full_helix_agent" &&
       (await localDeveloperController.invoke("inspect")).phase === "active");
    if (!developerReady || !runtime.setupContractPackageIdentity)
      return responsesNotReady("package_or_developer_grant_missing");
    let result: Awaited<ReturnType<typeof ownerSession.fetch>>;
    try {
      result = await ownerSession.fetch(
        `${runtime.origin}/api/desktop/setup-contract/requests`, {
          method: "GET", cache: "no-store", credentials: "include",
          headers: { Accept: "application/json", Origin: runtime.origin },
          signal: AbortSignal.timeout(10_000),
        });
    } catch {
      return responsesNotReady("approved_contract_read_failed");
    }
    if (!result.ok) return responsesNotReady("approved_contract_read_rejected");
    const body = await result.json();
    const approvedScope = approvedContractResponsesSession({
      body, requestId, profileRef: account.profileId,
      deviceRef: localDeveloperDevice.deviceId,
      executableSha256: runtime.setupContractPackageIdentity.executableSha256,
      packageSha256: runtime.setupContractPackageIdentity.packageSha256,
      nowMs: Date.now(),
      expectedConnectionKind: account.accountType === "user"
        ? "personal_stdio" : "developer_tunnel",
      verifiedPrivateUpdate: account.accountType === "developer" &&
        await verifiedSelectedScopePrivateUpdate(body),
      verifiedSignedUpdate: account.accountType === "user" &&
        Boolean(runtime.signedSetupContractPackageVersion),
    });
    if (!approvedScope) return responsesNotReady("approved_scope_not_current");
    const current = await resolveActiveDesktopAccount(runtime, ownerSession,
      AbortSignal.timeout(5_000));
    const currentTunnel = tunnelController.getState();
    if (owner !== mainWindow || owner.isDestroyed() ||
        ownerSession !== owner.webContents.session ||
        current.sessionId !== account.sessionId ||
        current.profileId !== account.profileId ||
        (account.accountType === "developer" &&
          (!currentTunnel.ready || currentTunnel.scope !== "full_helix_agent" ||
           (await localDeveloperController.invoke("inspect")).phase !== "active")))
      return responsesNotReady("owner_session_changed");
    const prior = runtime.providerCredentialBroker.responsesActionSessionState(
      requesterRef, account.sessionId);
    if (prior.contractRequestId === approvedScope.requestId)
      return prior.active &&
        prior.costBudget?.maximumMicros === approvedScope.maximumMicros
        ? { status: "approved" as const, ...prior }
        : responsesNotReady("prior_allowance_inactive_or_mismatched");
    if (!await runtime.providerCredentialBroker.responsesActionProviderKeyAvailable(
      requesterRef, account.sessionId)) return responsesNotReady("provider_key_unavailable");
    const continuationLedger = approvedScope.continueSelectedScopes
      ? openResponsesContinuationLedger(privateUserData, {
          requestId: approvedScope.requestId, profileRef: account.profileId,
          deviceRef: localDeveloperDevice.deviceId,
          maximumMicros: approvedScope.maximumMicros, maxCalls: 5_000,
          rateRevision: approvedScope.rate.revision,
          expiresAtMs: Date.now() + approvedScope.lifetimeMs,
        }) : null;
    if (approvedScope.continueSelectedScopes && !continuationLedger)
      return responsesNotReady("continuation_ledger_unavailable");
    const grantClaim = approvedScope.continueSelectedScopes ? null :
      claimSetupContractResponsesGrant(privateUserData,
        approvedScope.requestId);
    if (!approvedScope.continueSelectedScopes && !grantClaim)
      return responsesNotReady("grant_claim_unavailable");
    const remainingMs = continuationLedger
      ? Math.min(approvedScope.lifetimeMs,
          continuationLedger.expiresAtMs - Date.now())
      : approvedScope.lifetimeMs;
    if (remainingMs < 60_000) {
      continuationLedger?.close();
      grantClaim?.rollbackIfUnissued();
      return responsesNotReady("approved_lifetime_too_short");
    }
    const granted = runtime.providerCredentialBroker.authorizeResponsesActionSession({
      requesterRef, ownerSessionId: account.sessionId,
      model: RESPONSES_ACTION_PILOT_MODEL,
      lifetimeMs: remainingMs, maxCalls: 5_000,
      costLimit: { maximumMicros: approvedScope.maximumMicros,
        rate: approvedScope.rate },
      contractRequestId: approvedScope.requestId,
      ...(continuationLedger ? { continuationLedger } : {}),
    });
    if (!granted) {
      continuationLedger?.close();
      grantClaim?.rollbackIfUnissued();
    }
    markContractResponsesApplyStage(granted ? "allowance_approved" :
      "broker_authorization_rejected");
    return granted
      ? { status: "approved" as const,
          ...runtime.providerCredentialBroker.responsesActionSessionState(
            requesterRef, account.sessionId) }
      : { status: "not_ready" as const };
  };
  runtime.mcpTransitionBroker.setSetupContractResponsesApplyHandler(
    runtime.setupContractPackageIdentity ? async request => {
      markContractResponsesApplyStage("handler_entered");
      const owner = mainWindow;
      if (!owner || owner.isDestroyed() || quitting ||
          !isTrustedRendererUrl(owner.webContents.getURL(), runtime.origin)) {
        markContractResponsesApplyStage("owner_window_unavailable");
        throw new Error("setup_responses_apply_unavailable");
      }
      let account: Awaited<ReturnType<typeof resolveActiveDesktopAccount>>;
      try {
        account = await resolveActiveDesktopAccount(runtime,
          owner.webContents.session, AbortSignal.timeout(5_000));
      } catch {
        markContractResponsesApplyStage("owner_account_read_failed");
        throw new Error("setup_responses_apply_owner_account_unavailable");
      }
      let personalOwnerSessionId: string | null = null;
      if (account.accountType === "user") {
        let result: Awaited<ReturnType<typeof owner.webContents.session.fetch>>;
        try {
          result = await owner.webContents.session.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", cache: "no-store", credentials: "include",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(10_000),
            });
        } catch {
          markContractResponsesApplyStage("personal_owner_read_failed");
          throw new Error("setup_responses_apply_personal_owner_unavailable");
        }
        if (!result.ok) {
          markContractResponsesApplyStage("personal_owner_read_rejected");
          throw new Error("setup_responses_apply_personal_owner_required");
        }
        const body = await result.json() as { owner_session_ref?: unknown };
        personalOwnerSessionId = typeof body.owner_session_ref === "string"
          ? body.owner_session_ref : null;
      }
      if (!isDesktopSetupContractResponsesApplyAllowed(account,
          localDeveloperDevice.deviceId, request, personalOwnerSessionId)) {
        markContractResponsesApplyStage("personal_owner_mismatch");
        throw new Error("setup_responses_apply_owner_mismatch");
      }
      const applied = await approveContractResponses(request.requestId, owner, account);
      return applied.status === "approved" &&
        applied.contractRequestId === request.requestId && applied.costBudget
        ? { status: "approved" as const, contractRequestId: request.requestId,
            maximumMicros: applied.costBudget.maximumMicros,
            expiresAt: applied.expiresAt }
        : { status: "not_ready" as const };
    } : undefined,
  );
  ipcMain.handle(DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL, async (event, action: unknown, ...extra: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents || quitting ||
        !["state", "approve", "approveContract", "stop"].includes(String(action)) ||
        (action === "approveContract"
          ? extra.length !== 1 || typeof extra[0] !== "string" ||
            !/^[0-9a-f-]{36}$/iu.test(extra[0]) : extra.length !== 0))
      return { status: "unavailable" as const };
    const owner = mainWindow;
    const ownerSession = owner.webContents.session;
    try {
      const account = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      const requesterRef = responsesActionRequesterForProfile(account.profileId);
      if (action === "state") {
        const state = runtime.providerCredentialBroker.responsesActionSessionState(
          requesterRef, account.sessionId);
        const providerConfigured =
          await runtime.providerCredentialBroker.responsesActionProviderKeyAvailable(
            requesterRef, account.sessionId);
        return { status: state.active ? "active" as const : "inactive" as const,
          profileRef: account.profileId, allowanceKind: state.kind,
          providerConfigured, ...state };
      }
      if (action === "stop") {
        const recorded = runtime.providerCredentialBroker.revokeResponsesActionSession(requesterRef);
        const durable = stopResponsesContinuationLedgers(privateUserData,
          account.profileId, localDeveloperDevice.deviceId);
        return recorded && durable
          ? { status: "stopped" as const, remainingCalls: 0, maxCalls: 0,
              expiresAt: null }
          : { status: "not_ready" as const };
      }
      if (action === "approveContract")
        return await approveContractResponses(extra[0] as string, owner, account);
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
            ...runtime.providerCredentialBroker.responsesActionSessionState(
              requesterRef, account.sessionId) }
        : { status: "unavailable" as const };
    } catch { return { status: "not_ready" as const }; }
  });
  ipcMain.handle(DESKTOP_DISCORD_ISOLATED_TRANSCRIPTION_CHANNEL,
    async (event, request: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      const ownerWindow = mainWindow;
      if (extra.length || !ownerWindow || ownerWindow.isDestroyed() || quitting ||
          event.sender !== ownerWindow.webContents) return "unavailable";
      const ownerSession = ownerWindow.webContents.session;
      const readOwner = async () => {
        if (mainWindow !== ownerWindow || ownerWindow.isDestroyed() || quitting ||
            ownerWindow.webContents.session !== ownerSession ||
            !isTrustedRendererUrl(ownerWindow.webContents.getURL(), runtime.origin))
          return null;
        return resolveActiveDesktopAccount(runtime, ownerSession,
          AbortSignal.timeout(5_000)).catch(() => null);
      };
      const handler = createDiscordIsolatedTranscriptionNativeHandler({
        readOwner,
        keyForProfile: (profileId, developer) =>
          runtime.liveConnectionStore.keyForProfile(profileId, developer),
        postLocal: async (localPath, body, expected) => {
          const current = await readOwner();
          if (!current || current.profileId !== expected.profileId ||
              current.sessionId !== expected.sessionId ||
              current.accountType !== expected.accountType) return null;
          const response = await fetch(`${runtime.origin}${localPath}`, {
            method: "POST", signal: AbortSignal.timeout(8_000),
            headers: { "Content-Type": "application/json", Accept: "application/json",
              Origin: runtime.origin, [DESKTOP_SESSION_HEADER]: runtime.secret,
              Cookie: `helix_session=${expected.sessionId}` },
            body: JSON.stringify(body),
          });
          return response.ok ? response.json() : null;
        },
      });
      return handler(request).catch(() => "unavailable");
    });
  ipcMain.handle(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL, async (event, key: unknown, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length || !validCivilizationMapsBrowserKey(typeof key === "string" ? key.trim() : key)) {
      return { ok: false, code: "invalid_key_format" };
    }
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    try {
      runtime.civilizationMapsBrowserKeyStore.save(account.profileId, key);
      return { ok: true, configured: true };
    } catch { return { ok: false, code: "storage_unavailable" }; }
  });
  ipcMain.handle(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL, async (event, ...args: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (args.length) return { ok: false, code: "invalid_request" };
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    try {
      runtime.civilizationMapsBrowserKeyStore.clear(account.profileId);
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
  updater.setProfileHandoff({
    appDataPath: app.getPath("appData"),
    customProfile: updateProfileSelection.customProfile,
  });
  updater.initialize();
  const privateDevUpdateContext = resolvePrivateDevUpdateContext(
    process.execPath, app.isPackaged && __CASIMIR_PRIVATE_LOCAL_MVP__,
  );
  let autoResumeBusy = false;
  let autoResumeFinished = false;
  let autoResumeBlockedThisRun = false;
  let autoResumeNextCheckAtMs = 0;
  const tryAutoResumeFullHarness = async () => {
    if (autoResumeBusy || autoResumeFinished || autoResumeBlockedThisRun || quitting ||
        Date.now() < autoResumeNextCheckAtMs ||
        !privateDevUpdateContext || !mainWindow || mainWindow.isDestroyed()) return;
    autoResumeBusy = true;
    try {
      const ownerWindow = mainWindow;
      const ownerSession = ownerWindow.webContents.session;
      const account = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      if (account.accountType !== "developer") return;
      const current = tunnelController.getStateForAccount(account);
      const step = setupContractTunnelResumeStep(current,
        tunnelController.isBoundToAccountSession(account.sessionId));
      if (step === "complete") {
        autoResumeFinished = true;
        return;
      }
      if (step === "wait") return;
      if ((await localDeveloperController.invoke("inspect")).phase !== "active") return;
      const response = await ownerSession.fetch(
        `${runtime.origin}/api/desktop/setup-contract/full-harness-continuation`, {
          method: "GET", cache: "no-store", credentials: "include",
          headers: { Accept: "application/json", Origin: runtime.origin },
          signal: AbortSignal.timeout(5_000),
        });
      if (!response.ok) return;
      const body = await response.json().catch(() => null);
      if (body?.ok === true && body.continuation === null) {
        autoResumeNextCheckAtMs = Date.now() + 30_000;
        return;
      }
      const stopAtMs = readSetupContractAutoResumeStopAt(privateUserData);
      if (!eligibleFullHarnessContinuation(body?.continuation, {
        profileRef: account.profileId, deviceRef: localDeveloperDevice.deviceId,
        stopAtMs, nowMs: Date.now(),
      })) return;
      const channel = await readPrivateDevUpdateState(privateDevUpdateContext);
      if (!(["idle", "ready"].includes(channel.phase) && channel.profileSelected &&
          channel.selectedBuild === channel.runningBuild)) return;
      const trustResponse = await ownerSession.fetch(
        `${runtime.origin}/api/desktop/mcp-tunnel-transition/full-harness-trust`, {
          method: "GET", cache: "no-store", credentials: "include",
          headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5_000),
        });
      if (!trustResponse.ok ||
          (await trustResponse.json().catch(() => null))?.trust?.trusted !== true) return;
      const stillCurrent = await resolveActiveDesktopAccount(runtime, ownerSession,
        AbortSignal.timeout(5_000));
      if (autoResumeBlockedThisRun || ownerWindow !== mainWindow || ownerWindow.isDestroyed() ||
          stillCurrent.sessionId !== account.sessionId ||
          stillCurrent.profileId !== account.profileId ||
          readSetupContractAutoResumeStopAt(privateUserData) !== stopAtMs ||
          (await localDeveloperController.invoke("inspect")).phase !== "active") return;
      const recheckedStep = setupContractTunnelResumeStep(
        tunnelController.getStateForAccount(stillCurrent),
        tunnelController.isBoundToAccountSession(stillCurrent.sessionId));
      if (recheckedStep === "complete") {
        autoResumeFinished = true;
        return;
      }
      if (recheckedStep === "wait") return;
      mcpBootstrapGeneration += 1;
      mcpTunnelRecoverySupervisor?.cancel("scope_transition");
      const result = await startDesktopMcpTunnelForUserSession({
        controller: tunnelController, accountSessionId: account.sessionId,
        accountType: account.accountType,
        requestedScope: recheckedStep === "start_read_only"
          ? "local_supervisor_coordination_and_device_check" : "full_helix_agent",
      });
      if (recheckedStep === "start_read_only") {
        // The finite startup retry may have ended while an owner USB grant was
        // expired. A valid carried contract may restore read-only transport
        // after that grant returns, then recheck before moving to Full Harness.
        if (!result.ready) autoResumeNextCheckAtMs = Date.now() + 30_000;
      } else {
        autoResumeFinished = result.ready && result.scope === "full_helix_agent";
      }
    } catch { autoResumeNextCheckAtMs = Date.now() + 30_000; }
    finally { autoResumeBusy = false; }
  };
  const autoResumeTimer = setInterval(() => {
    // Recovery can restart an unexpectedly exited tunnel at read-only scope.
    // A prior successful continuation must not suppress the approved review
    // for the rest of this EXE session after that scope is lost.
    const state = tunnelController.getState();
    if (!state.ready || state.scope !== "full_helix_agent") autoResumeFinished = false;
    void tryAutoResumeFullHarness();
  }, 5_000);
  autoResumeTimer.unref();
  app.once("before-quit", () => clearInterval(autoResumeTimer));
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
  const codexMirrorEnabled = isCodexMirrorBuildEnabled({
    privateBuild: __CASIMIR_PRIVATE_LOCAL_MVP__,
    releaseBuild: desktopReleaseBuild,
    packagedBuild: app.isPackaged,
    environment: personalP1Environment,
  });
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
  const reconcileBackgroundTiming = () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed())
      mainWindow.webContents.setBackgroundThrottling(friendPublisherTiming.shouldThrottle(
        shouldThrottleRendererForMessageCloud(
          messageCloudController?.status() ?? { visible: false, source: null })));
  };
  const friendPublisherTiming = new FriendPublisherTiming(reconcileBackgroundTiming);
  stopFriendPublisherTiming = () => friendPublisherTiming.update(false);
  ipcMain.handle(DESKTOP_FRIEND_PUBLISHER_TIMING_CHANNEL, (event, active: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents ||
        event.senderFrame !== mainWindow.webContents.mainFrame)
      throw new Error("friend_publisher_sender_untrusted");
    if (typeof active !== "boolean") throw new Error("friend_publisher_timing_invalid");
    friendPublisherTiming.update(active);
    return { active: friendPublisherTiming.active };
  });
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
        reconcileBackgroundTiming();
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
      reconcileBackgroundTiming();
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
    if (!codexMirrorEnabled) return { status: "unavailable" };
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
    if (!codexMirrorEnabled) return { status: "unavailable" };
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
  streamGrantsForSetupRead = streamGrants;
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
    if (!["list", "grant", "grant-contract", "revoke", "read", "resume-read", "resume-save", "resume-clear"].includes(String(operation)))
      return { status: "unavailable", code: "codex_stream_operation_invalid" };
    let account;
    try { account = await streamAccount(event.sender.session); }
    catch { return { status: "unavailable", code: "codex_stream_account_required" }; }
    try {
      const readContractBody = async (): Promise<unknown | null> => {
        if (!runtime.setupContractPackageIdentity) return null;
        const response = await event.sender.session.fetch(
          `${runtime.origin}/api/desktop/setup-contract/requests`, {
            method: "GET", cache: "no-store", credentials: "include",
            headers: { Accept: "application/json", Origin: runtime.origin },
            signal: AbortSignal.timeout(5_000),
          });
        return response.ok ? response.json() : null;
      };
      const currentContractSource = async (body: unknown, requestId: string,
        sourceRef: string) => {
        if (!runtime.setupContractPackageIdentity) return null;
        return approvedContractDiscordSource({ body, requestId, sourceRef,
          profileRef: account.profileId, deviceRef: localDeveloperDevice.deviceId,
          executableSha256: runtime.setupContractPackageIdentity.executableSha256,
          packageSha256: runtime.setupContractPackageIdentity.packageSha256,
          nowMs: Date.now(),
          expectedConnectionKind: account.accountType === "user"
            ? "personal_stdio" : "developer_tunnel",
          verifiedPrivateUpdate: account.accountType === "developer" &&
            await verifiedSelectedScopePrivateUpdate(body),
          verifiedSignedUpdate: account.accountType === "user" &&
            Boolean(runtime.signedSetupContractPackageVersion) });
      };
      const activeGrants = async () => {
        const grants = streamGrants.list(account.profileId);
        if (!grants.some(grant => grant.contractRequestId)) return grants;
        const tunnel = mcpTunnelController?.getState();
        if (account.accountType === "developer" && (!tunnel?.ready ||
            tunnel.scope !== "full_helix_agent" ||
            (await localDeveloperController.invoke("inspect")).phase !== "active"))
          return grants.filter(grant => !grant.contractRequestId);
        const body = await readContractBody().catch(() => null);
        return filterCurrentContractDiscordGrants(grants, {
          body, profileRef: account.profileId,
          deviceRef: localDeveloperDevice.deviceId,
          executableSha256: runtime.setupContractPackageIdentity?.executableSha256 ?? "",
          packageSha256: runtime.setupContractPackageIdentity?.packageSha256 ?? "",
          nowMs: Date.now(), nativeReady: body !== null,
          expectedConnectionKind: account.accountType === "user"
            ? "personal_stdio" : "developer_tunnel",
          verifiedPrivateUpdate: account.accountType === "developer" &&
            await verifiedSelectedScopePrivateUpdate(body),
          verifiedSignedUpdate: account.accountType === "user" &&
            Boolean(runtime.signedSetupContractPackageVersion),
        });
      };
      if (operation === "list") return { status: "ready", profileRef: account.profileId,
        deviceRef: streamGrants.deviceRef,
        grants: await activeGrants() };
      if (operation === "grant-contract") {
        const requestId = typeof request?.requestId === "string" ? request.requestId : "";
        const sourceRef = typeof request?.sourceRef === "string" ? request.sourceRef : "";
        if (!runtime.setupContractPackageIdentity ||
            account.accountType === "developer" &&
              (!mcpTunnelController?.getState().ready ||
               mcpTunnelController.getState().scope !== "full_helix_agent" ||
               (await localDeveloperController.invoke("inspect")).phase !== "active"))
          return { status: "unavailable", code: "codex_stream_contract_not_ready" };
        const approved = async () => {
          return currentContractSource(await readContractBody(), requestId, sourceRef);
        };
        const first = await approved();
        if (!first) return { status: "unavailable", code: "codex_stream_contract_not_current" };
        const existing = (await activeGrants())
          .find(grant => grant.sourceRef === sourceRef);
        if (existing && (!existing.expiresAt ||
            Date.parse(existing.expiresAt) >= first.expiresAtMs))
          return { status: "ready", profileRef: account.profileId,
            deviceRef: streamGrants.deviceRef, grant: existing };
        const binary = findInstalledCodexDesktopBinary();
        if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
        const taskId = sourceRef.slice("codex-thread:".length);
        const reader = new CodexConversationReader(binary);
        try { await reader.readRecent(taskId, 3, 1); }
        finally { reader.stop(); }
        const currentAccount = await streamAccount(event.sender.session);
        const currentTunnel = mcpTunnelController?.getState();
        const second = await approved();
        if (currentAccount.accountType !== account.accountType ||
            currentAccount.sessionId !== account.sessionId ||
            currentAccount.profileId !== account.profileId ||
            !mainWindow || mainWindow.isDestroyed() ||
            event.sender !== mainWindow.webContents ||
            account.accountType === "developer" &&
              (!currentTunnel?.ready || currentTunnel.scope !== "full_helix_agent" ||
               (await localDeveloperController.invoke("inspect")).phase !== "active") ||
            !second || second.expiresAtMs !== first.expiresAtMs)
          return { status: "unavailable", code: "codex_stream_contract_changed" };
        const grant = streamGrants.add(account.profileId,
          `codex://threads/${taskId}`, `Codex chat ${taskId}`, null,
          { requestId, expiresAt: new Date(second.expiresAtMs).toISOString() });
        return { status: "ready", profileRef: account.profileId,
          deviceRef: streamGrants.deviceRef, grant };
      }
      if (operation === "resume-read" || operation === "resume-save" || operation === "resume-clear") {
        const roomId = typeof request?.roomId === "string" ? request.roomId : "";
        if (!isCodexStreamRoomId(roomId))
          return { status: "unavailable", code: "codex_stream_resume_invalid" };
        if (operation === "resume-read") {
          const selection = streamGrants.resumeSelection(account.profileId, roomId);
          const grants = await activeGrants();
          return { status: "ready", selection: selection &&
            selection.sourceRefs.every(ref => grants.some(grant => grant.sourceRef === ref))
            ? selection : null };
        }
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
        const grants = await activeGrants();
        if ((candidate.sourceRefs as string[]).some(ref =>
            !grants.some(grant => grant.sourceRef === ref)))
          return { status: "unavailable", code: "codex_stream_grant_not_current" };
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
      if (!streamGrants.list(account.profileId).some(grant =>
          grant.sourceRef === sourceRef))
        return { status: "unavailable", code: "codex_stream_grant_not_found" };
      if (operation === "revoke") {
        streamGrants.revoke(account.profileId, sourceRef);
        return { status: "ready", deviceRef: streamGrants.deviceRef,
          sourceRef, revoked: true };
      }
      if (!(await activeGrants()).some(grant => grant.sourceRef === sourceRef))
        return { status: "unavailable", code: "codex_stream_grant_not_current" };
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
      if (!streamReader) streamReader = new CodexConversationReader(binary);
      if (streamReaderIdle) clearTimeout(streamReaderIdle);
      const taskId = sourceRef.slice("codex-thread:".length);
      const turns = await streamReader.readRecent(taskId, 3, 1);
      const current = await streamAccount(event.sender.session);
      if (current.profileId !== account.profileId ||
          !(await activeGrants()).some(grant => grant.sourceRef === sourceRef))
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

  ipcMain.handle(DESKTOP_DISCORD_PERSONAL_STREAM_CHANNEL,
    async (event, request: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !mainWindow || event.sender !== mainWindow.webContents ||
          quitting || personalP1Environment.CASIMIR_DISCORD_PERSONAL_STREAM_NATIVE !== "1" ||
          personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1")
        return { status: "unavailable", code: "discord_personal_stream_native_required" };
      try {
        const response = await event.sender.session.fetch(
          `${runtime.origin}/api/account/session/native-identity`, {
            method: "GET", credentials: "include", cache: "no-store",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(5_000),
          });
        const account = response.ok ? parsePersonalMcpRegistrationAccount(
          await response.json().catch(() => null)) : null;
        if (!account) throw new Error("discord_personal_stream_account_required");
        const deviceId = loadOrCreateDesktopDeviceIdentity({
          userDataPath: privateUserData }).deviceId;
        const installationId = desktopPersonalMcpInstallationId(deviceId);
        const context = { profileId: account.profileId,
          auth0Subject: account.auth0Subject, installationId, deviceId };
        const assertOwner = createPersonalMcpP1SelectedOwnerCheck({
          expected: account, serviceOrigin: runtime.origin,
          fetchAccount: (url, options) => personalMcpP1AuthenticatedLoopbackFetch(
            new URL(String(url)), account.sessionId, options, runtime.secret),
          isOwnerWindowCurrent: () => !quitting && !event.sender.isDestroyed() &&
            mainWindow?.webContents === event.sender &&
            isTrustedRendererUrl(event.sender.getURL(), runtime.origin),
        });
        const assertDevice = createPersonalMcpP1NativeContextReader({
          ...context, sessionId: account.sessionId,
          serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
          serviceEpoch: runtime.personalMcpServiceEpoch,
        });
        const send = createDiscordPersonalStreamClient({ context,
          keyStore: new PersonalMcpInstallationKeyStore(context),
          assertOwner, assertDevice: async () => { await assertDevice(); },
          hasLocalGrant: async sourceRef => {
            const grant = streamGrants.list(account.profileId)
              .find(item => item.sourceRef === sourceRef);
            if (!grant) return false;
            if (!grant.contractRequestId) return true;
            const identity = runtime.setupContractPackageIdentity;
            if (!identity) return false;
            const response = await event.sender.session.fetch(
              `${runtime.origin}/api/desktop/setup-contract/requests`, {
                method: "GET", cache: "no-store", credentials: "include",
                headers: { Accept: "application/json", Origin: runtime.origin },
                signal: AbortSignal.timeout(5_000),
              }).catch(() => null);
            const body = response?.ok ? await response.json().catch(() => null) : null;
            return filterCurrentContractDiscordGrants([grant], {
              body, profileRef: account.profileId, deviceRef: deviceId,
              executableSha256: identity.executableSha256,
              packageSha256: identity.packageSha256, nowMs: Date.now(),
              nativeReady: body !== null,
              expectedConnectionKind: "personal_stdio",
            }).length === 1;
          },
        });
        const receipt = await send(request);
        return { status: "ready", receipt };
      } catch { return { status: "unavailable",
        code: "discord_personal_stream_native_required" }; }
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
      const assertOwner = createSolarObservationOwnerGuard(async () => {
        const response = await event.sender.session.fetch(`${runtime.origin}/api/account/session`, {
          method: "GET", signal: AbortSignal.timeout(5000), cache: "no-store",
          credentials: "include", headers: { Accept: "application/json" },
        });
        return response.ok
          ? parseSolarObservationSaveAccount(await response.json().catch(() => null)) : null;
      });
      const authorize = async () => {
        const assertSender = () => {
          if (!isSolarObservationSaveSenderTrusted({ sender: event.sender, frame: event.senderFrame,
              owner: mainWindow, trustedUrl: url => isTrustedRendererUrl(url, runtime.origin) }))
            throw new Error("Untrusted observation save sender");
        };
        assertSender();
        await assertOwner();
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
  ipcMain.handle(DESKTOP_SOLAR_ROB_PFSS_VIEW_SAVE_CHANNEL, async (event, text: unknown) => {
    if (solarSavePending) return { status: "failed", reason: "Another solar save is pending" };
    solarSavePending = true;
    try {
      const assertOwner = createSolarObservationOwnerGuard(async () => {
        const response = await event.sender.session.fetch(`${runtime.origin}/api/account/session`, {
          method: "GET", signal: AbortSignal.timeout(5000), cache: "no-store",
          credentials: "include", headers: { Accept: "application/json" },
        });
        return response.ok
          ? parseSolarObservationSaveAccount(await response.json().catch(() => null)) : null;
      });
      const authorize = async () => {
        const assertSender = () => {
          if (!isSolarObservationSaveSenderTrusted({ sender: event.sender, frame: event.senderFrame,
              owner: mainWindow, trustedUrl: url => isTrustedRendererUrl(url, runtime.origin) }))
            throw new Error("Untrusted ROB view save sender");
        };
        assertSender();
        await assertOwner();
        assertSender();
      };
      return await createSolarRobPfssViewSaver({ authorize, selectDestination: async () => {
        if (!mainWindow || mainWindow.isDestroyed()) throw new Error("Solar view window closed");
        const selected = await dialog.showSaveDialog(mainWindow, {
          title: "Save verified ROB/GONG display recipe (model bytes not included)",
          defaultPath: `solar-rob-pfss-view-${Date.now()}.json`,
          filters: [{ name: "ROB view recipe", extensions: ["json"] }],
        });
        return solarObservationDialogDestination(selected);
      } })(text);
    } finally {
      solarSavePending = false;
    }
  });
  ipcMain.handle(DESKTOP_SOLAR_ROB_IMAGE_ENDPOINT_SAVE_CHANNEL, async (event, text: unknown) => {
    if (solarSavePending) return { status: "failed", reason: "Another solar save is pending" };
    solarSavePending = true;
    try {
      const assertOwner = createSolarObservationOwnerGuard(async () => {
        const response = await event.sender.session.fetch(`${runtime.origin}/api/account/session`, {
          method: "GET", signal: AbortSignal.timeout(5000), cache: "no-store",
          credentials: "include", headers: { Accept: "application/json" },
        });
        return response.ok
          ? parseSolarObservationSaveAccount(await response.json().catch(() => null)) : null;
      });
      const authorize = async () => {
        const assertSender = () => {
          if (!isSolarObservationSaveSenderTrusted({ sender: event.sender, frame: event.senderFrame,
              owner: mainWindow, trustedUrl: url => isTrustedRendererUrl(url, runtime.origin) }))
            throw new Error("Untrusted endpoint export sender");
        };
        assertSender();
        await assertOwner();
        assertSender();
      };
      return await createSolarRobImageEndpointSaver({ authorize, selectDestination: async () => {
        if (!mainWindow || mainWindow.isDestroyed()) throw new Error("Solar view window closed");
        const selected = await dialog.showSaveDialog(mainWindow, {
          title: "Save ROB model endpoint projection (display coordinates only)",
          defaultPath: `solar-rob-image-endpoints-${Date.now()}.json`,
          filters: [{ name: "Endpoint projection", extensions: ["json"] }],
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
      desktopAuth0Environment.HELIX_AGENT_OAUTH_AUDIENCE,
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
  let personalRegistrationBusy = false;
  ipcMain.handle(DESKTOP_PERSONAL_MCP_DEVICE_REGISTRATION_CHANNEL,
    async (event, action: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !mainWindow || event.sender !== mainWindow.webContents ||
          quitting || (action !== "inspect" && action !== "start" &&
            action !== "check"))
        return { available: false, phase: "unavailable" };
      let trust: ReturnType<typeof parsePersonalMcpDomainTrust> = null;
      try { trust = parsePersonalMcpDomainTrust(personalP1Environment); }
      catch { /* An invalid trust pin cannot enable approval status. */ }
      const available = personalP1Environment.CASIMIR_PERSONAL_TOTP_DEVICE_REGISTRATION === "1" &&
        trust !== null && await isPersonalMcpP1WebsiteConfigured(trust);
      if (action === "inspect" || !available) {
        return { available, checkAvailable: available,
          phase: available ? "ready" : "unavailable" };
      }
      if (personalRegistrationBusy) return { available: true, phase: "busy" };
      personalRegistrationBusy = true;
      try {
        const response = await event.sender.session.fetch(
          `${runtime.origin}/api/account/session/native-identity`, {
            method: "GET", credentials: "include", cache: "no-store",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(5_000),
          });
        const account = response.ok ? parsePersonalMcpRegistrationAccount(
          await response.json().catch(() => null)) : null;
        if (!account) return { available: true, phase: "account_required" };
        if (action === "check") {
          if (!trust) return { available: true, phase: "unavailable" };
          const deviceId = loadOrCreateDesktopDeviceIdentity({
            userDataPath: privateUserData }).deviceId;
          const context = { profileId: account.profileId,
            auth0Subject: account.auth0Subject,
            installationId: desktopPersonalMcpInstallationId(deviceId), deviceId };
          const store = new PersonalMcpInstallationKeyStore(context);
          if (!await store.read()) return { available: true, phase: "not_approved" };
          const target = { auth0Subject: context.auth0Subject,
            installationId: context.installationId, deviceId: context.deviceId };
          const authority = await createPersonalMcpDomainAuthorityHttpReader({
            context, domainPublicKey: trust.publicKey, domainKeyId: trust.keyId,
            keyStore: store,
          })(target);
          return { available: true,
            phase: isApprovedPersonalMcpDomainRegistration(target, authority)
              ? "approved" : "not_approved" };
        }
        await activePersonalMcpDeviceRegistration?.close();
        activePersonalMcpDeviceRegistration = null;
        const deviceId = loadOrCreateDesktopDeviceIdentity({
          userDataPath: privateUserData }).deviceId;
        const store = new PersonalMcpInstallationKeyStore({
          profileId: account.profileId,
          auth0Subject: account.auth0Subject,
          installationId: desktopPersonalMcpInstallationId(deviceId), deviceId,
        });
        const lease = await startPersonalMcpDeviceRegistrationLoopback({ store });
        if (quitting || mainWindow?.webContents !== event.sender) {
          await lease.close();
          return { available: true, phase: "unavailable" };
        }
        activePersonalMcpDeviceRegistration = lease;
        try { await shell.openExternal(lease.launchUrl); }
        catch {
          activePersonalMcpDeviceRegistration = null;
          await lease.close();
          return { available: true, phase: "unavailable" };
        }
        return { available: true, phase: "browser_opened" };
      } catch { return { available: true, phase: "unavailable" }; }
      finally { personalRegistrationBusy = false; }
    });
  let personalP1Busy = false;
  let personalP1Processing = false;
  let personalP1LastCompletion: PersonalMcpP1Completion | null = null;
  ipcMain.handle(DESKTOP_PERSONAL_MCP_P1_CONNECTION_CHANNEL,
    async (event, action: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !mainWindow || event.sender !== mainWindow.webContents ||
          quitting || (action !== "inspect" && action !== "start" &&
            action !== "resume" && action !== "completion"))
        return { available: false, phase: "unavailable" };
      if (action === "completion") {
        const last = personalP1LastCompletion;
        if (!last) return { completion: null };
        try {
          const response = await event.sender.session.fetch(
            `${runtime.origin}/api/account/session/native-identity`, {
              method: "GET", credentials: "include", cache: "no-store",
              headers: { Accept: "application/json" },
              signal: AbortSignal.timeout(5_000),
            });
          const account = response.ok ? parsePersonalMcpRegistrationAccount(
            await response.json().catch(() => null)) : null;
          return { completion: personalMcpP1CompletionForAccount(last, account) };
        } catch { return { completion: null }; }
      }
      let trust: ReturnType<typeof parsePersonalMcpDomainTrust> = null;
      try { trust = parsePersonalMcpDomainTrust(personalP1Environment); }
      catch { /* Invalid domain trust never enables P1. */ }
      const codexBinary = findInstalledCodexDesktopBinary();
      const stdioScript = path.join(path.dirname(process.execPath),
        "resources", "app.asar", "dist", "personal-mcp-stdio.cjs");
      const localPhase = resolvePersonalMcpP1LocalAvailability({
        packaged: app.isPackaged,
        deviceRegistrationEnabled:
          personalP1Environment.CASIMIR_PERSONAL_TOTP_DEVICE_REGISTRATION === "1",
        contextEnabled: personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT === "1",
        issueEnabled: personalP1Environment.CASIMIR_PERSONAL_MCP_P1_ISSUE === "1",
        trustPinned: trust !== null,
        stdioPresent: existsSync(stdioScript),
        codexInstalled: Boolean(codexBinary),
      });
      const phase = localPhase === "ready" && trust !== null
        ? await isPersonalMcpP1WebsiteConfigured(trust)
          ? "ready" : "website_unavailable"
        : localPhase;
      const available = phase === "ready";
      if (action === "inspect" || !available)
        return { available, phase };
      if (personalP1Busy || personalP1Processing)
        return { available: true, phase: "busy" };
      personalP1Busy = true;
      let connectionStage = "account_identity";
      try {
        const readAccountIdentity = () => event.sender.session.fetch(
          `${runtime.origin}/api/account/session/native-identity`, {
            method: "GET", credentials: "include", cache: "no-store",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(12_000),
          });
        let response: Response;
        try { response = await readAccountIdentity(); }
        catch {
          if (quitting || event.sender.isDestroyed() ||
              mainWindow?.webContents !== event.sender ||
              !isTrustedRendererUrl(event.sender.getURL(), runtime.origin))
            throw Error("personal_mcp_p1_owner_changed");
          connectionStage = "account_identity_retry";
          response = await readAccountIdentity();
        }
        connectionStage = response.ok ? "account_identity_parse" :
          `account_identity_http_${response.status}`;
        const account = response.ok ? parsePersonalMcpRegistrationAccount(
          await response.json().catch(() => null)) : null;
        if (!account) return { available: true, phase: "account_required" };
        if (action === "start") personalP1LastCompletion = null;
        connectionStage = "device_key";
        const deviceId = loadOrCreateDesktopDeviceIdentity({
          userDataPath: privateUserData }).deviceId;
        const installationId = desktopPersonalMcpInstallationId(deviceId);
        const keyStore = new PersonalMcpInstallationKeyStore({
          profileId: account.profileId, auth0Subject: account.auth0Subject,
          installationId, deviceId,
        });
        if (!await keyStore.read())
          return { available: true, phase: "device_required" };
        connectionStage = "native_device_sync";
        const binding = { ...account, installationId, deviceId,
          serviceEpoch: runtime.personalMcpServiceEpoch };
        const assertOwnerStillSelected = createPersonalMcpP1SelectedOwnerCheck({
          expected: account, serviceOrigin: runtime.origin,
          fetchAccount: (url, options) => event.sender.session.fetch(String(url), options),
          isOwnerWindowCurrent: () => !quitting && !event.sender.isDestroyed() &&
            mainWindow?.webContents === event.sender &&
            isTrustedRendererUrl(event.sender.getURL(), runtime.origin),
          onStage: stage => {
            if (connectionStage === "owner_check" ||
                connectionStage.startsWith("owner_check_"))
              connectionStage = `owner_check_${stage}`;
          },
        });
        const readNativeBinding = createPersonalMcpP1NativeContextReader({
          ...binding, serviceOrigin: runtime.origin,
          desktopSecret: runtime.secret,
          onStage: stage => {
            if (connectionStage === "native_binding" ||
                connectionStage.startsWith("native_binding_"))
              connectionStage = `native_binding_${stage}`;
          },
        });
        await createPersonalMcpP1NativeDeviceSync({
          serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
          sessionId: account.sessionId,
        })();
        connectionStage = "native_binding";
        const nativeBinding = await readNativeBinding();
        connectionStage = "owner_check";
        await assertOwnerStillSelected();
        const discoveryPathForSlot = (slot: string) => path.join(
          privateUserData, "state", `personal-mcp-${slot}.json`);
        const pending = new PersonalMcpP1PendingStore({
          profileId: account.profileId, auth0Subject: account.auth0Subject,
          installationId, deviceId,
        });
        const rollbackGrant = createPersonalMcpP1RollbackHttpClient({
          serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
        });
        const resume = createPersonalMcpP1ResumeHttpClient({
          serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
          readCurrentNativeBinding: readNativeBinding,
          discoveryPathForSlot,
          onStage: stage => {
            if (connectionStage === "service_resume" ||
                connectionStage.startsWith("service_resume_"))
              connectionStage = `service_resume_${stage}`;
          },
        });
        const registerSaved = async (slotId: string, discoveryPath: string) => {
          const registered = await registerPersonalMcpWithCodex({
            codexBinary: codexBinary!, casimirExe: process.execPath,
            stdioScript, slotId, profileId: account.profileId,
            installationId, deviceId, discoveryPath,
          });
          try {
            await readNativeBinding();
            await assertOwnerStillSelected();
            await registered.confirm();
          } catch (error) {
            if (registered.changed) await registered.rollback().catch(() => {
              throw Error("personal_mcp_p1_config_cleanup_failed");
            });
            throw error;
          }
        };
        connectionStage = "pending_recovery";
        const recovered = await recoverPersonalMcpP1PendingEnrollment({
          context: { profileId: account.profileId,
            auth0Subject: account.auth0Subject, installationId, deviceId,
            recoveryGeneration: nativeBinding.recoveryGeneration,
            identityBindingRevision: nativeBinding.identityBindingRevision },
          pending,
          lookup: createPersonalMcpP1LookupHttpClient({
            serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
            readCurrentNativeBinding: readNativeBinding,
          }),
          credentialStore: slot => new PersonalMcpCredentialStore(slot),
          serviceIdentityStore: slot => new PersonalMcpServiceIdentityStore(slot),
          rollback: rollbackGrant, resume,
          register: async (_grant, target, discoveryPath) =>
            registerSaved(target.slotId, discoveryPath),
          assertCurrent: async () => {
            await readNativeBinding();
            await assertOwnerStillSelected();
          },
        });
        if (recovered === "reconnected")
          return { available: true, phase: "reconnected" };
        if (action === "resume") {
          connectionStage = "codex_inspection";
          const saved = await inspectPersonalMcpCodexRegistration({
            codexBinary: codexBinary!, casimirExe: process.execPath,
            profileId: account.profileId, installationId, deviceId,
            discoveryPathForSlot,
          });
          if (!saved) return { available: true, phase: "approval_required" };
          connectionStage = "credential_read";
          const credential = await new PersonalMcpCredentialStore(saved.slotId)
            .read({ profileId: account.profileId, installationId, deviceId });
          if (!credential || credential.grant.auth0Subject !== account.auth0Subject)
            return { available: true, phase: "approval_required" };
          connectionStage = "service_resume";
          const discoveryPath = await resume(credential);
          connectionStage = "final_owner_check";
          await assertOwnerStillSelected();
          connectionStage = "codex_registration";
          await registerSaved(saved.slotId, discoveryPath);
          return { available: true, phase: "reconnected" };
        }
        await activePersonalMcpP1Approval?.close();
        activePersonalMcpP1Approval = null;
        const previousRegistration = await inspectPersonalMcpCodexRegistration({
          codexBinary: codexBinary!, casimirExe: process.execPath,
          profileId: account.profileId, installationId, deviceId,
          discoveryPathForSlot,
        });
        let approvalStage = "handoff";
        const notifyCompletion = (phase: "configured" | "approval_failed") => {
          personalP1LastCompletion = { profileId: account.profileId,
            auth0Subject: account.auth0Subject, phase,
            stage: phase === "approval_failed" ? approvalStage : undefined,
            at: Date.now() };
          if (!event.sender.isDestroyed() && mainWindow?.webContents === event.sender)
            event.sender.send(DESKTOP_PERSONAL_MCP_P1_COMPLETION_CHANNEL,
              { phase, stage: phase === "approval_failed" ? approvalStage : undefined });
        };
        let preparedTarget: Awaited<ReturnType<typeof pending.read>> = null;
        const lease = await startPersonalMcpP1Enrollment({
          binding, serviceOrigin: runtime.origin,
          desktopSecret: runtime.secret, keyStore, readNativeBinding,
          rollbackGrant,
          onGrantRolledBack: async () => {
            if (!previousRegistration) return;
            const current = await inspectPersonalMcpCodexRegistration({
              codexBinary: codexBinary!, casimirExe: process.execPath,
              profileId: account.profileId, installationId, deviceId,
              discoveryPathForSlot,
            });
            if (current?.slotId !== previousRegistration.slotId) return;
            const credential = await new PersonalMcpCredentialStore(current.slotId)
              .read({ profileId: account.profileId, installationId, deviceId });
            if (!credential || credential.grant.auth0Subject !== account.auth0Subject)
              return;
            await assertOwnerStillSelected();
            const discoveryPath = await resume(credential);
            await registerSaved(current.slotId, discoveryPath);
          },
          onPrepared: async target => {
            await pending.write(target);
            preparedTarget = target;
          },
          onGranted: async (grant, slotId) => {
            approvalStage = "owner_check";
            await assertOwnerStillSelected();
            const target = { installationId, deviceId, slotId,
              clientFingerprintSha256: grant.clientFingerprintSha256,
              scopes: [...grant.scopes] };
            const start = createPersonalMcpP1StartHttpClient({
              serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
              readCurrentNativeBinding: readNativeBinding,
              discoveryPathForSlot,
            });
            approvalStage = "local_service";
            const discoveryPath = await start(grant, target);
            const registration = {
              codexBinary: codexBinary!, casimirExe: process.execPath,
              stdioScript, slotId, profileId: account.profileId,
              installationId, deviceId, discoveryPath,
            };
            let rollbackRegistration: (() => Promise<void>) | null = null;
            try {
              approvalStage = "codex_registration";
              const result = await registerPersonalMcpWithCodex(registration);
              rollbackRegistration = result.changed ? result.rollback : null;
              approvalStage = "binding_recheck";
              await readNativeBinding();
              await assertOwnerStillSelected();
              approvalStage = "codex_confirmation";
              await result.confirm();
              approvalStage = "pending_cleanup";
              await pending.clear(target);
            } catch (error) {
              if (rollbackRegistration) {
                const failedStage = approvalStage;
                approvalStage = "codex_rollback";
                await rollbackRegistration().catch(() => {
                  throw Error("personal_mcp_p1_config_cleanup_failed");
                });
                approvalStage = failedStage;
              }
              if (error instanceof Error && error.message === "personal_mcp_codex_entry_conflict")
                approvalStage = "codex_registration_conflict";
              throw error;
            }
          },
          startApproval: async input => startPersonalMcpP1ApprovalLoopback({
            ...input,
            onReceipt: async (receipt, target) => {
              if (personalP1Processing) throw Error("personal_mcp_p1_busy");
              personalP1Processing = true;
              try {
                await assertOwnerStillSelected();
                await input.onReceipt(receipt, target);
                notifyCompletion("configured");
              } catch (error) {
                notifyCompletion("approval_failed");
                throw error;
              } finally { personalP1Processing = false; }
            },
          }),
        });
        if (quitting || mainWindow?.webContents !== event.sender) {
          await lease.close();
          if (preparedTarget) await pending.clear(preparedTarget);
          return { available: true, phase: "unavailable" };
        }
        activePersonalMcpP1Approval = lease;
        try { await shell.openExternal(lease.launchUrl); }
        catch {
          activePersonalMcpP1Approval = null;
          await lease.close();
          if (preparedTarget) await pending.clear(preparedTarget);
          return { available: true, phase: "unavailable" };
        }
        return { available: true, phase: "browser_opened" };
      } catch (error) {
        const codexReason = error instanceof Error &&
          /^personal_mcp_codex_(?:inspect_failed|cli_unavailable|entry_conflict|configuration_invalid)$/u
            .test(error.message) ? error.message : null;
        return { available: true, phase: "unavailable",
          stage: codexReason ?? (action === "resume" ? connectionStage : undefined) };
      }
      finally { personalP1Busy = false; }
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
        const currentAccount = await resolveActiveDesktopAccount(runtime, event.sender.session,
          AbortSignal.timeout(5_000)).catch(() => null);
        if (!currentAccount || !sameActiveDesktopAccountSession(account, currentAccount))
          return { ok: false, code: "outcome_unconfirmed", requestId: answer.requestId };
        return { ok: true, answer };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_STATUS_CHANNEL,
    async (event, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length) return { ok: false, code: "invalid_request" };
      let account: ActiveDesktopAccount;
      try { account = await resolveActiveDesktopAccount(runtime, event.sender.session,
        AbortSignal.timeout(5_000)); }
      catch { return { ok: false, code: "sign_in_required" }; }
      try {
        const status = await runtime.managedAiDeviceLinkClient
          .cappedStatus(account.profileId);
        const currentAccount = await resolveActiveDesktopAccount(runtime,
          event.sender.session, AbortSignal.timeout(5_000)).catch(() => null);
        if (!currentAccount || !sameActiveDesktopAccountSession(account, currentAccount))
          return { ok: false, code: "service_unavailable" };
        return { ok: true, status };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_TEXT_TURN_CHANNEL,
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
        const answer = await runtime.managedAiDeviceLinkClient
          .answerCapped(account.profileId, prompt);
        const currentAccount = await resolveActiveDesktopAccount(runtime,
          event.sender.session, AbortSignal.timeout(5_000)).catch(() => null);
        if (!currentAccount || !sameActiveDesktopAccountSession(account, currentAccount))
          return { ok: false, code: "outcome_unconfirmed",
            requestId: answer.requestId };
        return { ok: true, answer };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_AGENT_PROBE_CHANNEL,
    async (event, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length) return { ok: false, code: "invalid_request" };
      let account: ActiveDesktopAccount;
      try { account = await resolveActiveDesktopAccount(runtime,
        event.sender.session, AbortSignal.timeout(5_000)); }
      catch { return { ok: false, code: "sign_in_required" }; }
      try {
        const answer = await runtime.managedAiDeviceLinkClient
          .probeCappedAgent(account.profileId);
        const currentAccount = await resolveActiveDesktopAccount(runtime,
          event.sender.session, AbortSignal.timeout(5_000)).catch(() => null);
        if (!currentAccount || !sameActiveDesktopAccountSession(account, currentAccount))
          return { ok: false, code: "outcome_unconfirmed",
            requestId: answer.requestId };
        return { ok: true, answer };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL,
    async (event, request: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (cappedVoiceBusy) return { ok: false, code: "already_running" };
      if (extra.length || !request || typeof request !== "object" ||
          Array.isArray(request)) return { ok: false, code: "invalid_request" };
      const values = request as Record<string, unknown>;
      if (Object.keys(values).sort().join(",") !==
          "contract_request_id,contract_review_revision,contract_task_ref,maximum_seconds,media_binding_id" ||
          typeof values.contract_request_id !== "string" ||
          !/^[0-9a-f-]{36}$/u.test(values.contract_request_id) ||
          typeof values.contract_review_revision !== "string" ||
          !/^[0-9a-f]{64}$/u.test(values.contract_review_revision) ||
          typeof values.contract_task_ref !== "string" ||
          !/^[A-Za-z0-9:_-]{8,200}$/u.test(values.contract_task_ref) ||
          typeof values.media_binding_id !== "string" ||
          !/^shared_realtime_room:[0-9a-f-]{36}:[0-9a-f-]{36}$/u
            .test(values.media_binding_id) ||
          !Number.isSafeInteger(values.maximum_seconds) ||
          (values.maximum_seconds as number) < 1 ||
          (values.maximum_seconds as number) > 3_600)
        return { ok: false, code: "invalid_request" };
      if (!runtime.setupContractPackageIdentity || !mainWindow ||
          mainWindow.isDestroyed() || mainWindow.webContents !== event.sender)
        return { ok: false, code: "contract_unavailable" };
      cappedVoiceBusy = true;
      try {
        const ownerSession = event.sender.session;
        const account = await resolveActiveDesktopAccount(runtime,
          ownerSession, AbortSignal.timeout(5_000));
        if (account.accountType !== "user")
          return { ok: false, code: "account_unavailable" };
        const identity = runtime.setupContractPackageIdentity;
        const deviceRef = loadOrCreateDesktopDeviceIdentity({
          userDataPath: privateUserData }).deviceId;
        const mediaBindingId = values.media_binding_id as string;
        const roomId = mediaBindingId.slice(0,
          "shared_realtime_room:".length + 36);
        const review = await watchCappedLiveOwnerReview({
          requestId: values.contract_request_id as string,
          reviewedRevision: values.contract_review_revision as string,
          taskId: values.contract_task_ref as string,
          roomId, maximumSeconds: values.maximum_seconds as number,
          profileId: account.profileId, ownerSessionId: account.sessionId,
          installationId: deviceRef,
          executableSha256: identity.executableSha256,
          packageSha256: identity.packageSha256,
          readRequests: async signal => {
            if (quitting || !mainWindow || mainWindow.isDestroyed() ||
                mainWindow.webContents !== event.sender ||
                !isTrustedRendererUrl(mainWindow.webContents.getURL(),
                  runtime.origin)) throw Error("owner_window_unavailable");
            const current = await resolveActiveDesktopAccount(runtime,
              ownerSession, signal);
            if (!sameActiveDesktopAccountSession(account, current))
              throw Error("owner_session_changed");
            const result = await ownerSession.fetch(
              `${runtime.origin}/api/desktop/setup-contract/requests`, {
                method: "GET", cache: "no-store", credentials: "include",
                headers: { Accept: "application/json", Origin: runtime.origin },
                signal,
              });
            if (!result.ok) throw Error("owner_review_unavailable");
            return await result.json();
          },
        });
        if (review.signal.aborted) {
          review.stop();
          return { ok: false, code: "contract_unavailable" };
        }
        try {
          const answer = await runtime.managedAiDeviceLinkClient
            .startCappedLive(account.profileId, {
              maximumSeconds: values.maximum_seconds as number,
              mediaBindingId, contractSignal: review.signal,
              contractRequestId: values.contract_request_id as string,
              contractReviewRevision: values.contract_review_revision as string,
              contractTaskRef: values.contract_task_ref as string,
              contractDeviceRef: deviceRef,
            });
          const currentAccount = await resolveActiveDesktopAccount(runtime,
            ownerSession, AbortSignal.timeout(5_000)).catch(() => null);
          if (review.signal.aborted || !currentAccount ||
              !sameActiveDesktopAccountSession(account, currentAccount))
            return { ok: false, code: "outcome_unconfirmed",
              requestId: answer.requestId };
          return { ok: true, answer };
        } finally { review.stop(); }
      } catch (error) {
        return error instanceof CappedMembershipNativeVoiceError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      } finally { cappedVoiceBusy = false; }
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
            issuer: desktopAuth0Environment.HELIX_AGENT_OAUTH_ISSUER,
            clientId: desktopAuth0Environment.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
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
          issuer: desktopAuth0Environment.HELIX_AGENT_OAUTH_ISSUER,
          clientId: desktopAuth0Environment.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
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
          issuer: desktopAuth0Environment.HELIX_AGENT_OAUTH_ISSUER,
          clientId: desktopAuth0Environment.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID,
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
  ipcMain.handle(DESKTOP_MCP_TUNNEL_STATE_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveTunnelStatusAccount(() =>
      resolveActiveDesktopAccount(runtime, event.sender.session,
        AbortSignal.timeout(5000)));
    if (event.sender === mainWindow?.webContents) {
      await tunnelController.revalidateActiveAccount(account);
    }
    return tunnelController.getStateForAccount(account);
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_CONFIGURE_CHANNEL, async (event, input: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    if (account.accountType !== "developer") {
      throw new Error("mcp_tunnel_developer_account_required");
    }
    mcpBootstrapGeneration += 1;
    mcpTunnelRecoverySupervisor?.cancel("credentials_reconfigured");
    return tunnelController.configure(input, account.profileId);
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_START_CHANNEL, async (event, input: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const request = parseDesktopMcpTunnelStartRequest(input);
    if (!request) throw new Error("mcp_tunnel_start_request_invalid");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    mcpBootstrapGeneration += 1;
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
    const account = await resolveActiveDesktopAccount(
      runtime, event.sender.session, AbortSignal.timeout(5000),
    );
    autoResumeBlockedThisRun = true;
    stopSetupContractAutoResume(privateUserData);
    mcpBootstrapGeneration += 1;
    const state = await tunnelController.stopForAccountSession(account.sessionId);
    mcpTunnelRecoverySupervisor?.cancel("operator_stop");
    return state;
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_CLEAR_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(
      runtime, event.sender.session, AbortSignal.timeout(5000),
    );
    autoResumeBlockedThisRun = true;
    stopSetupContractAutoResume(privateUserData);
    mcpBootstrapGeneration += 1;
    const state = await tunnelController.clearForAccountSession(account.sessionId);
    mcpTunnelRecoverySupervisor?.cancel("credentials_cleared");
    return state;
  });
  ipcMain.handle(DESKTOP_MCP_TUNNEL_OPEN_ADMIN_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await assertDeveloperAccount(event.sender.session, "mcp_tunnel_developer_account_required", AbortSignal.timeout(5000));
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    if (!tunnelController.isBoundToAccountSession(account.sessionId) ||
        !await tunnelController.revalidateActiveAccount(account)) {
      throw new Error("Tunnel account session changed before opening its admin UI");
    }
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
  ipcMain.handle(DESKTOP_MINECRAFT_INTEGRATED_WORLD_STATE_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    return inspectDesktopMinecraftIntegratedWorld({
      userDataPath: app.getPath("userData"), ownerProfileId: account.profileId,
    });
  });
  ipcMain.handle(DESKTOP_MINECRAFT_INTEGRATED_WORLD_SELECT_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    const selection = await dialog.showOpenDialog({
      title: "Select the integrated Minecraft world",
      message: "Choose the exact world folder inside your Fabric game directory's saves folder. Its Helix Fabric sensor must already be installed.",
      properties: ["openDirectory", "dontAddToRecent"],
    });
    if (selection.canceled || selection.filePaths.length !== 1) {
      return inspectDesktopMinecraftIntegratedWorld({
        userDataPath: app.getPath("userData"), ownerProfileId: account.profileId,
      });
    }
    const currentAccount = await resolveActiveDesktopAccount(runtime,
      event.sender.session).catch(() => null);
    if (!currentAccount || !sameActiveDesktopAccountSession(account, currentAccount))
      throw new Error("desktop_account_changed");
    return saveDesktopMinecraftIntegratedWorld({
      userDataPath: app.getPath("userData"), ownerProfileId: account.profileId,
      worldDirectory: selection.filePaths[0],
    });
  });
  ipcMain.handle(DESKTOP_MINECRAFT_INTEGRATED_WORLD_CLEAR_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const account = await resolveActiveDesktopAccount(runtime, event.sender.session);
    return clearDesktopMinecraftIntegratedWorld({
      userDataPath: app.getPath("userData"), ownerProfileId: account.profileId,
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
      if (!details.isSameDocument) stopFriendPublisherTiming?.();
      reviewedConnectorImportOwner?.invalidate();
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
    stopFriendPublisherTiming?.();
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
    stopFriendPublisherTiming?.();
    invalidatePrivateEnvironment();
    texturePackOverlayController?.stop("main_window_closed");
    stopEnvironmentMissionHud?.();
    stopMessageCloud?.();
    if (mainWindow === window) mainWindow = null;
  });

  mainWindow = window;
  recordLoad({ kind: "load_started" });
  try {
    const initialPath = "/desktop";
    await window.loadURL(`${runtime.origin}${initialPath}`);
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
    mcpBootstrapGeneration += 1;
    void closeDesktopAuth0LoopbackCallback();
    void activeAuth0ProfileCallback?.close();
    void activePersonalMcpDeviceRegistration?.close();
    void activePersonalMcpP1Approval?.close();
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
        expectedBinaryContentSha256: tunnelArtifact.executableContentSha256,
        expectedBinaryLength: tunnelArtifact.executableLength,
        binaryVersion: tunnelArtifact.version,
        userDataPath: app.getPath("userData"),
        runtimeOrigin: mcpTunnelScopeRouter.origin,
        desktopSessionSecret: desktopRuntime.secret,
        storage: safeStorage,
        resolveAccountForSession: async (accountSessionId) => {
          const window = mainWindow;
          const runtime = desktopRuntime;
          if (!runtime || !window || window.isDestroyed()) {
            throw new Error("mcp_tunnel_native_window_unavailable");
          }
          const account = await resolveActiveDesktopAccount(
            runtime,
            window.webContents.session,
            AbortSignal.timeout(5000),
          );
          if (account.sessionId !== accountSessionId) {
            throw new Error("Tunnel account session changed before scope transition");
          }
          return { profileId: account.profileId, accountType: account.accountType };
        },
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
              window.webContents.send(DESKTOP_MCP_TUNNEL_STATE_CHANNEL);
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
      const bootstrapGeneration = ++mcpBootstrapGeneration;
      void autoStartReadOnlyAfterAccountRestore({
        controller: mcpTunnelController,
        isCancelled: () => quitting || bootstrapGeneration !== mcpBootstrapGeneration ||
          !mainWindow || mainWindow.isDestroyed(),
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

