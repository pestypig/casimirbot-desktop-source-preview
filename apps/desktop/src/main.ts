import {openSelectedBrowser,spikeSetupEvidence,suggestSpikeWorld,worldLocked} from "./spike-setup";
import { currentInstallationCatalog, installationCatalogPath, sameCurrentInstallationCatalog } from "../../../shared/subscriber-installation-catalog";
import { catalogChatRequest, initialObjectiveRequest, planCommand, plannedChatRequest, retainPlanReply, surveyComparison } from "../../../shared/subscriber-objective-plan";
import { planResearchRequest } from "../../../shared/subscriber-plan-research";
import { reviewPrompt } from "./subscriber-milestone-suggestion";
import {chatIndexRequest,chatIndexResult,summarizeChat} from "../../../shared/subscriber-chat-index";
import { compareObjectives, subscriberActivityRequest, subscriberActivityResult } from "../../../shared/subscriber-agent-activity";
import { roomAttemptsHeader, roomChangeHeader, roomPlanCommand, roomProgressHeader, roomStrategyHeader, roomSubjectRevisionHeader, roomSubjectWorkHeader, roomUnsettledHeader } from "../../../shared/subscriber-room-goals";
import { canFundGuardPlanning } from "./subscriber-spike-allowance";
import { subscriberAgentStepMicrosUsd, subscriberChatRequest, subscriberOwnerReply, subscriberGuardCommand, subscriberAfterGuard, subscriberGuardStatus, subscriberQueuedRecheck, subscriberDirectionAnswer, subscriberStorageReviewFailures, requestsPickupRecovery, requestsGuardContinuation,
  requestsStoppedSpike, isPickupReview, retryPlayDraft, type SubscriberCapabilityReadiness, type SubscriberStorageEvidence,
  agentFollowup, spikeSurveyAgain, type SubscriberPostcardLayout } from "../../../shared/subscriber-agent-chat";
import { incompleteClarificationScope, readOnlyReplyScope, subscriberStatusOnly } from "../../../shared/subscriber-chat-intent";
import { z } from "zod";
import { createPrivateSpikeBountyRecorder } from "../../../shared/spike-bounty-native-store";
import { jobDesktopRequest, jobOwnerAction, spikeJobsPath, type SpikeJobsView } from "../../../shared/spike-execution-job";
import { openSpikeJob } from "./spike-job-review";
import { externalSpikeReview } from "./external-spike-review";
import { desktopRecoveryCommand, recoveryQuery } from "../../../shared/external-spike-review";
import { subscriberMicrophoneRequest, subscriberMicrophoneSeconds } from "../../../shared/subscriber-microphone";
import { discoveryEndings, SubscriberAgentTranscript } from "./subscriber-agent-transcript";
import type { ReviewedOtherWork } from "./subscriber-plan-comparison";
import {setupAction,setupChecks} from "./setup-preview";
import { projectSubscriberProgramReadiness } from "./subscriber-program-readiness";
import { REMOTE_WORK_API } from "../../../shared/remote-work";
import { createResidentHuskRehearsalCue } from "./spike-husk-rehearsal-cue";
import { finishGuardSummary, inspectSpikeAccess, rethrowGuardDeadline, SubscriberSpikeTransfer } from "./subscriber-spike-transfer";
import {spikeChatStart,type ObjectiveStart} from "../../../shared/spike-game-chat";
import {SpikeGameChat,checkLinkedOrder,pairForSpikeChat,spikeChatEntry,type GameTurn} from "./spike-game-chat";
import {plannerCheckRequest} from "../../../shared/spike-planner-check";
import {PrivateSpikePlannerCheck} from "./private-spike-planner-check";
import {SubscriberCompanionField,fieldDialog,fieldFailure,fieldSelection,type FieldHost} from "./subscriber-companion-field";
import { subscriberActorStartupErrors } from "../../../shared/subscriber-spike-storage";
import { SubscriberSpikeStorage } from "./subscriber-spike-storage";
import { readGuardSummary, storageReadbackOffer, type StorageReadback } from "./subscriber-storage-readback";
import { askStoragePlanner, requestStorageChoice, privateDiscoverySurvey, storagePlanDetail, readStorageDiscovery, readStorageDiscoveryReadiness,
  requestChatStorageReview, StorageShortfall, validateDiscoveryChoice, displaySurvey, surveyStorageAgain, surveyFingerprint } from "./spike-storage-discovery";
import {passageKey} from "../../../shared/spike-passage-local";
import {startRecovery,recoveryVaultReady} from "./spike-recovery";
import {companionReview,planningReasoningLabel} from "./spike-companion-permissions";
import {previewExploration,type Exploration} from "./spike-exploration";
import { readSpikeWorldPlan } from "./spike-world-plan";
import { DESKTOP_READ_SPIKE_WORLD_PLAN_CHANNEL } from "./channels";
import { appendOAuthDiagnostic, oauthRejectionDiagnosticEvent } from "./oauth-diagnostic-journal";
import { readSpikePlanningInput, type SpikeSlot } from "../../../shared/private-spike-planning";
import { comparePrivateSpikeTransfer, describeSpikeProposal, loadSpikeContext, refreshMarkedSpikeChests, recheckSpikeInventories, readSubscriberMoveApproval, reserveSpikeMove, residentPlanForObservations, saveSpikeContext, spikeIntegratedWorldId } from "./private-spike-chest-observation";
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
import { remoteWorkDesktopWorkspacePath, remoteWorkNativeApprovalUrl }
  from "../../../shared/remote-work-native";
import { deliverRemoteWorkLaunch, readSingleRemoteWorkLaunch } from "./remote-work-launch";
import { LiveConnectionStore } from "./live-connection-store";
import { createMusicDesktop } from "./local-music/desktop";
import { startMusicBroker } from "./local-music/broker";
import { DESKTOP_LOCAL_MUSIC_CHANNEL } from "./channels";
import { CappedMembershipNativeVoiceError, ManagedAiDeviceLinkClient,
  ManagedAiNativeTextError, subscriberAgentRoute } from "./managed-ai-device-link";
import { watchCappedLiveOwnerReview } from "./capped-membership-live-owner-watch";
import { CAPPED_MEMBERSHIP_PAID_VOICE_MAX_SECONDS, readCappedMembershipVoiceContext,
  readCappedMembershipVoiceDestination } from
  "../../../shared/capped-membership-voice-context";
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
import { resolveDesktopAuth0RuntimeEnvironment, resolveDesktopFriendsCoordinationOrigin,
  type DesktopG8QualificationProfile } from
  "./auth0-public-release-config";
import { createFriendsPartiesSessionStorage } from "./friends-parties-session-storage";
import { inspectPersonalMcpP1Build } from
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
import { failDelegatedFriendStart, unverifiedDelegatedFriendStart } from
  "./friend-stream-agent-rollback";
import { dispatchFriendStreamStartAfterPreflight } from
  "./friend-stream-agent-preflight";
import { CodexConversationReader, codexMirrorTaskFromOwnerGrant, codexPlayChatFromResidentStatus, findInstalledCodexDesktopBinary,
  isRetryableCodexMirrorReadFailure } from "./codex-conversation-reader";
import { connectCodexRecoveryProxy, quitInstalledCodexDesktop,
  recoverCodexGoal, selectCodexRecoveryTarget } from "./codex-goal-recovery";
import { CodexStreamReadGrants, grantMatchesBoundRequest, isCodexStreamRoomId,
  preferCurrentContractGrants, type CodexStreamGrantPurpose } from
  "./codex-stream-read-grants";
import { discordStreamSourceRef } from "../../../shared/discord-stream-selection";
import { codexThreadIdFromLink, codexThreadIdSchema } from "../../../shared/discord-stream-selection";
import { friendStreamSourceSchema, friendStreamSelectedAudienceSchema } from
  "../../../shared/helix-friend-stream";
import { friendStreamAgentAckSchema, type FriendStreamAgentAck,
  type FriendStreamAgentCommand } from "../../../shared/desktop-friend-stream-agent-control";
import { runAgentTurn, wireSimulatorOwner } from "./installed-simulator-bridge";
declare const __CASIMIR_PRIVATE_LOCAL_MVP__: boolean;
declare const __CASIMIR_SUBSCRIBER_REHEARSAL__: boolean;
declare const __CASIMIR_WINDOW_PREVIEW_CAPTURE__: boolean;
declare const __CASIMIR_DESKTOP_RELEASE__: boolean;
declare const __CASIMIR_DESKTOP_G8_QUALIFICATION__: DesktopG8QualificationProfile | null;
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
  realpathSync,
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
import { approvedContractFriendSource, projectCurrentContractFriendGrants } from
  "./setup-contract-friend-authorization";
import { currentSetupContractCodexGrants } from "./setup-contract-codex-grants";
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
  DESKTOP_AUTH0_ROOM_CONNECTION_STATUS_PATH,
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
  DESKTOP_REMOTE_WORK_APPROVAL_OPEN_CHANNEL,
  DESKTOP_REMOTE_WORK_JOBS_OPEN_CHANNEL,
  DESKTOP_CODEX_PLAY_CHAT_READ_CHANNEL,
  DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL,
  DESKTOP_PERSONAL_MCP_DEVICE_REGISTRATION_CHANNEL,
  DESKTOP_PERSONAL_MCP_P1_CONNECTION_CHANNEL,
  DESKTOP_PERSONAL_MCP_P1_COMPLETION_CHANNEL,
  DESKTOP_SUBSCRIBER_AGENT_CHAT_CHANNEL,
  DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL,
  DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_STATUS_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_TEXT_TURN_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_AGENT_PROBE_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_AGENT_BRIEF_CHANNEL, DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL,
  DESKTOP_CAPPED_MEMBERSHIP_VOICE_STOP_CHANNEL,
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
  DESKTOP_FRIEND_STREAM_AGENT_COMMAND_CHANNEL,
  DESKTOP_FRIEND_STREAM_AGENT_ACK_CHANNEL,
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
import { installWindowPreviewCapture, registerWindowPreviewScheme } from "./window-preview-capture";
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
  DESKTOP_AUTH0_PROFILE_REQUEST_TIMEOUT_MS,
  waitForDesktopAuth0ProfileClaim,
} from "./auth0-desktop-profile-claim";
import {
  buildDesktopServiceEnvironment,
  resolveDesktopRoomAuthority,
  resolveDesktopServiceHeapLimitMb,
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
  DesktopFriendStreamDiagnosticError,
  startDesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBroker,
  type DesktopMcpTunnelTransitionBrokerRequest,
  type DesktopWorkstationPresentRequest,
  type DesktopPersonalMcpFriendStreamControlRequest,
  type DesktopPersonalMcpFriendStreamControlResult,
  type DesktopFriendStreamDiagnosticStage,
  type DesktopFriendStreamDiagnosticCode,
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
  readActiveDesktopSessionCookie, resolveActiveDesktopAccountFromCookie, readSubscriberDesktopIdentity, readSubscriberRoomReadiness,
  checkSubscriberSpikeRooms,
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
  inspectSpikeSaveDirectory,
  inspectSelectedMinecraftWorldDirectory,
  isCurrentDesktopMinecraftWorld,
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

const windowPreviewCaptureEnabled = process.platform === "win32" &&
  typeof __CASIMIR_WINDOW_PREVIEW_CAPTURE__ !== "undefined" && __CASIMIR_WINDOW_PREVIEW_CAPTURE__;
if (windowPreviewCaptureEnabled) registerWindowPreviewScheme();

const desktopReleaseBuild = typeof __CASIMIR_DESKTOP_RELEASE__ !== "undefined" &&
  __CASIMIR_DESKTOP_RELEASE__ === true;
const g8Qualification = typeof __CASIMIR_DESKTOP_G8_QUALIFICATION__ !== "undefined"
  ? __CASIMIR_DESKTOP_G8_QUALIFICATION__ : null;
const desktopAuth0Environment = resolveDesktopAuth0RuntimeEnvironment({
  releaseBuild: desktopReleaseBuild,
  processEnv: process.env,
  qualificationProfile: g8Qualification,
});
const personalP1Environment = resolvePersonalMcpP1RuntimeEnvironment({
  releaseBuild: desktopReleaseBuild || g8Qualification !== null,
  compiledConfig:
    typeof __CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE_CONFIG__ !== "undefined"
      ? __CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE_CONFIG__ : null,
  processEnv: desktopAuth0Environment,
});
if (g8Qualification) personalP1Environment.CASIMIR_PRIVATE_SETUP_CONTRACT = "1";

const DESKTOP_SESSION_HEADER = "X-Casimir-Desktop-Session";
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
  spikeStartupSecret: string;
  spikeBountyRecorder: ReturnType<typeof createPrivateSpikeBountyRecorder>;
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
const subscriberSpikeTransfer = new SubscriberSpikeTransfer();
const subscriberSpikeStorage = new SubscriberSpikeStorage();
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
let delegatedFriendCommandInFlight = false;
const delegatedFriendIdempotency = new Map<string, {
  binding: string; audience: string; expiresAtMs: number;
  result: DesktopPersonalMcpFriendStreamControlResult;
}>();
const pendingFriendAgentAcks = new Map<string, {
  window: BrowserWindow; requestId: string; action: "start" | "stop";
  resolve: (ack: FriendStreamAgentAck) => void;
  reject: (error: Error) => void;
}>();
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
let pendingRemoteWorkLaunch = readSingleRemoteWorkLaunch(process.argv);
const flushRemoteWorkLaunch = (window: BrowserWindow, origin: string) => {
  if (pendingRemoteWorkLaunch && deliverRemoteWorkLaunch(window, origin, pendingRemoteWorkLaunch)) pendingRemoteWorkLaunch = null;
};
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
const organicMinecraftTestRequested = app.commandLine.hasSwitch("organic-minecraft-test");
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
  // On Windows Electron has already applied --user-data-dir to getPath("userData").
  unoverriddenUserDataPath: path.join(app.getPath("appData"), app.getName()),
  localAppDataPath: process.env.LOCALAPPDATA,
  overridePath: configuredUserDataPath,
});
const organicMinecraftTestLaunch = organicMinecraftTestRequested && app.isPackaged &&
  typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ &&
  explicitUserDataPath !== null && desktopProfile.isolatedTestProfile;
if (desktopProfile.userDataPath !== app.getPath("userData")) {
  app.setPath("userData", desktopProfile.userDataPath);
}
const subscriberRehearsal = typeof __CASIMIR_SUBSCRIBER_REHEARSAL__ !== "undefined" &&
  __CASIMIR_SUBSCRIBER_REHEARSAL__ && process.env.CASIMIR_LOCAL_SUBSCRIBER_REHEARSAL === "1";
// Qualify hosted grants only on the isolated private build. Neither a public
// installation nor the local allowance simulator can enter this path.
const managedSpikeAccess = !subscriberRehearsal && app.isPackaged && desktopProfile.isolatedTestProfile &&
  typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ &&
  personalP1Environment.CASIMIR_PRIVATE_SETUP_CONTRACT === "1";
if (subscriberRehearsal) {
  const root = process.env.LOCALAPPDATA;
  const expected = root && path.join(realpathSync(root), "CasimirBot-private-validation", "subscriber-postcard-rehearsal");
  if (!app.isPackaged || !desktopProfile.isolatedTestProfile || !expected ||
      path.relative(expected, realpathSync(app.getPath("userData"))) !== "")
    throw Error("Subscriber rehearsal requires its dedicated isolated profile.");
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
  socketTimeoutMs?: number,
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
      }, runtime.secret, socketTimeoutMs),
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
  const managedAiDeviceLinkClient = typeof __CASIMIR_SUBSCRIBER_REHEARSAL__ !== "undefined" &&
    __CASIMIR_SUBSCRIBER_REHEARSAL__ && subscriberRehearsal
    ? new (await import("./private-subscriber-rehearsal")).PrivateSubscriberRehearsal({
      userDataPath: path.join(userDataPath, "simulated-device"), storage: safeStorage,
      fetchImpl: async () => { throw Error("Local rehearsal has no external funding connection"); },
    })
    : new ManagedAiDeviceLinkClient({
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
      residentHuskRehearsalCue: createResidentHuskRehearsalCue(
        process.env.CASIMIR_DESKTOP_SPIKE_HUSK_REHEARSAL_CONFIG),
      openAiApiKey: process.env.OPENAI_API_KEY,
      requestSubscriberSpikeChoice: (body, onDispatch) => subscriberSpikeTransfer.choose(body, onDispatch),
      requestSubscriberSpikeTactic: body => subscriberSpikeTransfer.chooseTactic(body),
      observeSpikePreview: body => subscriberSpikeStorage.preview(body),
      requestSubscriberStorageChoice: body => subscriberSpikeStorage.choose(body),
      readMembershipHostedRoomSetup: async profileId => {
        const runtime = desktopRuntime;
        const ownerWindow = mainWindow;
        if (!runtime || !ownerWindow || ownerWindow.isDestroyed() || quitting ||
            !isTrustedRendererUrl(ownerWindow.webContents.getURL(), runtime.origin)) return false;
        const ownerSession = ownerWindow.webContents.session;
        const account = await resolveActiveDesktopAccount(runtime, ownerSession, AbortSignal.timeout(2_000));
        if (account.profileId !== profileId) return false;
        const status = await managedAiDeviceLinkClient.cappedStatus(profileId);
        if (status.hostedRoomSetupAvailable !== true) return false;
        const current = await resolveActiveDesktopAccount(runtime, ownerSession, AbortSignal.timeout(2_000));
        return desktopRuntime === runtime && mainWindow === ownerWindow && !ownerWindow.isDestroyed() &&
          !quitting && sameActiveDesktopAccountSession(account, current);
      },
      validateContractResponsesGrant: async (requestId, ownerSessionId, use) => {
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
          if (!result.ok)
            return (use === "resident_program" || use === "resident_storage" || use === "resident_tactics") &&
              (result.status === 408 || result.status === 429 || result.status >= 500)
              ? "unavailable" : false;
          const body = await result.json();
          const current = approvedContractResponsesSession({
            body, requestId,
            profileRef: account.profileId, deviceRef: deviceIdentity.deviceId,
            executableSha256: runtime.setupContractPackageIdentity.executableSha256,
            packageSha256: runtime.setupContractPackageIdentity.packageSha256,
            nowMs: Date.now(), use,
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
        } catch (error) {
          // An unreadable check gives the broker no authority to dispatch, but
          // it also does not establish that the owner revoked the allowance.
          return (use === "resident_program" || use === "resident_storage" || use === "resident_tactics") &&
            !(error instanceof Error && error.message === "mcp_tunnel_active_account_session_required")
            ? "unavailable" : false;
        }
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
  const spikeStartupSecret = randomBytes(32).toString("base64url");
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
      label: request.panelId === "project-window-preview" && request.targetId === "window-preview-result"
        ? "Window Preview"
        : request.controlId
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
        const purpose = request.purpose ?? "discord";
        const localGrants = streamGrants.list(account.profileId, purpose);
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
        const currentGrants = currentSetupContractCodexGrants(localGrants, {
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
        }, { purpose, contractRequestId: request.contractRequestId });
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
      onPersonalMcpFriendStreamControl: setupContractEnabled
        ? (request, signal) => controlPersonalMcpFriendStream(request, signal)
        : undefined,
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
        // A snapshot write can stall the installed service for several seconds.
        // Recheck the live cookie after the wait, even if the renderer is unchanged.
        const account = await resolveActiveDesktopAccount(
          runtime, rendererSession, AbortSignal.timeout(12_000),
        ).catch(() => null);
        if (!account || account.sessionId !== request.sessionId ||
            await readActiveDesktopSessionCookie(() => rendererSession.cookies.get({
              url: runtime.origin, name: "helix_session",
            })).catch(() => null) !== request.sessionId) return false;
        return window === mainWindow && !window.isDestroyed() && !quitting &&
          window.webContents.session === rendererSession &&
          isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) &&
          account.baseAccountType === "user" &&
          account.profileId === request.profileId;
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
  let spikeBountyRecorder: DesktopRuntime["spikeBountyRecorder"] = null;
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
    const serviceHeapLimitMb = resolveDesktopServiceHeapLimitMb(userDataPath);
    appendStartupJournal(startupJournal, "host", `service_heap_limit_mb=${serviceHeapLimitMb}`, secret);
    const desktopServiceEnvironment = buildDesktopServiceEnvironment({
      processEnv: personalP1Environment,
      releaseBuild: desktopReleaseBuild,
      onWorkPilotPairConflict: () => appendStartupJournal(startupJournal, "host",
        "remote_work_simulator_disabled=conflicting_pilot_roles", secret),
      privateBuild: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" &&
        __CASIMIR_PRIVATE_LOCAL_MVP__,
      packagedBuild: app.isPackaged,
      isolatedTestProfile: explicitUserDataPath !== null && desktopProfile.isolatedTestProfile,
      g8Qualification: g8Qualification !== null,
      organicMinecraftTest: organicMinecraftTestLaunch,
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
    });
    spikeBountyRecorder = createPrivateSpikeBountyRecorder(
      typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__,
      desktopServiceEnvironment, userDataPath);
    const simulatorPipe = app.isPackaged && !desktopReleaseBuild &&
      typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__;
    child = spawn(
      process.execPath,
      [`--max-old-space-size=${serviceHeapLimitMb}`, serverEntry],
      {
        cwd: runtimeRoot,
        env: {
        ...desktopServiceEnvironment,
        ...spikeBountyRecorder?.serviceEnv,
        CASIMIR_SIMULATOR_JOURNAL: simulatorPipe ? path.join(userDataPath, "state", "simulator") : undefined,
        CASIMIR_LOCAL_SUBSCRIBER_REHEARSAL: subscriberRehearsal ? "1" : "0",
        CASIMIR_PRIVATE_MANAGED_SPIKE_ACCESS: managedSpikeAccess ? "1" : "0",
        ELECTRON_RUN_AS_NODE: "1",
        HELIX_LOCAL_MUSIC_BROKER_ORIGIN: localMusicBroker.origin,
        HELIX_LOCAL_MUSIC_BROKER_TOKEN: localMusicBroker.token,
        NODE_ENV: typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? "development" : "production",
        ...(desktopReleaseBuild && app.isPackaged ? { CASIMIR_SPIKE_NATIVE_STARTUP_SECRET: spikeStartupSecret } : {}),
        ...(typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? {
          CASIMIR_LOCAL_HOSTED_MVP: "1",
          CASIMIR_SPIKE_NATIVE_STARTUP_SECRET: spikeStartupSecret,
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
        stdio: simulatorPipe ? ["ignore", "pipe", "pipe", "ipc"] : ["ignore", "pipe", "pipe"],
        windowsHide: true,
      },
    ) as ChildProcessByStdio<null, Readable, Readable>;
    if (simulatorPipe) wireSimulatorOwner(child, dialog, () => {
      const runtime = desktopRuntime, owner = mainWindow;
      if (runtime?.child === child && owner && !owner.isDestroyed() &&
          isTrustedRendererUrl(owner.webContents.getURL(), runtime.origin)) return owner;
    }, owner => resolveActiveDesktopAccount(desktopRuntime!, owner.webContents.session, AbortSignal.timeout(2000)),
      process.env.CASIMIR_DUCK_BROWSER_PREVIEW==="1" ? managedAiDeviceLinkClient : undefined);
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
    spikeStartupSecret,
    spikeBountyRecorder,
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

const sendFriendAgentCancel = (window: BrowserWindow,
  command: FriendStreamAgentCommand & { action: "start" | "stop" }) => {
  if (!window.isDestroyed() && !window.webContents.isDestroyed())
    window.webContents.send(DESKTOP_FRIEND_STREAM_AGENT_COMMAND_CHANNEL,
      { ...command, action: "cancel" satisfies FriendStreamAgentCommand["action"] });
};

/** A narrow native-to-owner-renderer handshake. It never clicks UI controls or
 * accepts a source/audience from MCP. A missing ACK cannot be a success. */
const sendFriendAgentCommand = (window: BrowserWindow,
  command: FriendStreamAgentCommand & { action: "start" | "stop" },
  signal: AbortSignal): Promise<FriendStreamAgentAck> =>
  new Promise((resolve, reject) => {
    if (signal.aborted || window.isDestroyed() || window.webContents.isDestroyed()) {
      reject(new Error("friend_stream_agent_renderer_unavailable"));
      return;
    }
    const finish = (error?: Error, ack?: FriendStreamAgentAck) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      pendingFriendAgentAcks.delete(command.commandId);
      if (error) {
        if (command.action === "start") sendFriendAgentCancel(window, command);
        reject(error);
      } else if (ack) resolve(ack);
    };
    const onAbort = () => finish(new Error("friend_stream_agent_cancelled"));
    const timer = setTimeout(() => finish(new Error("friend_stream_agent_ack_timeout")), 25_000);
    pendingFriendAgentAcks.set(command.commandId, {
      window, requestId: command.requestId, action: command.action,
      resolve: ack => finish(undefined, ack), reject: error => finish(error),
    });
    signal.addEventListener("abort", onAbort, { once: true });
    try { window.webContents.send(DESKTOP_FRIEND_STREAM_AGENT_COMMAND_CHANNEL, command); }
    catch { finish(new Error("friend_stream_agent_renderer_unavailable")); }
  });

const friendStreamAgentDiagnosticCode = (
  failure: unknown,
): DesktopFriendStreamDiagnosticCode => {
  if (!(failure instanceof Error)) return "unexpected";
  switch (failure.message) {
    case "friend_stream_agent_native_unavailable":
    case "friend_stream_agent_command_busy":
    case "friend_stream_agent_cancelled":
    case "friend_stream_agent_ack_timeout":
    case "friend_stream_agent_renderer_unavailable":
      return "unavailable";
    case "friend_stream_agent_target_invalid": return "target_invalid";
    case "friend_stream_agent_owner_changed": return "owner_changed";
    case "friend_stream_agent_contract_changed": return "contract_changed";
    case "friend_stream_agent_idempotency_conflict": return "idempotency_conflict";
    case "friend_stream_agent_idempotency_stale": return "idempotency_stale";
    case "friend_stream_agent_postcondition_unavailable":
      return "publisher_state_unavailable";
    case "friend_stream_agent_postcondition_invalid":
      return "publisher_state_invalid";
    case "friend_stream_agent_renderer_denied": return "renderer_denied";
    case "friend_stream_agent_postcondition_mismatch":
      return "postcondition_mismatch";
    default: return "unexpected";
  }
};

async function controlPersonalMcpFriendStream(
  request: DesktopPersonalMcpFriendStreamControlRequest,
  signal: AbortSignal,
): Promise<DesktopPersonalMcpFriendStreamControlResult> {
  if (delegatedFriendCommandInFlight)
    throw new DesktopFriendStreamDiagnosticError("preflight", "unavailable");
  delegatedFriendCommandInFlight = true;
  let diagnosticStage: DesktopFriendStreamDiagnosticStage = "preflight";
  const dispatched = { command: null as
    (FriendStreamAgentCommand & { action: "start" | "stop" }) | null };
  let ownerWindow: BrowserWindow | null = null;
  let rollback: { runtime: DesktopRuntime; sessionId: string;
    revision: string; installationId: string } | null = null;
  let alreadyStartedUnverified = false;
  try {
    const runtime = desktopRuntime;
    const grants = streamGrantsForSetupRead;
    const window = mainWindow;
    ownerWindow = window;
    if (!runtime || !window || !grants || window.isDestroyed() || quitting ||
        personalP1Environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1" ||
        !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin) ||
        !runtime.setupContractPackageIdentity || signal.aborted)
      throw new Error("friend_stream_agent_native_unavailable");
    const packageIdentity = runtime.setupContractPackageIdentity;
    const rendererSession = window.webContents.session;
    const deviceId = loadOrCreateDesktopDeviceIdentity({
      userDataPath: app.getPath("userData") }).deviceId;
    const taskId = codexThreadIdSchema.safeParse(request.taskRef).success
      ? request.taskRef.toLowerCase() : codexThreadIdFromLink(request.taskRef);
    const sourceRef = taskId ? `codex-thread:${taskId}` : null;
    if (!sourceRef || request.deviceId !== deviceId ||
        !/^personal_mcp_grant:[a-f0-9]{64}$/u.test(request.accountSessionId))
      throw new Error("friend_stream_agent_target_invalid");
    const sameWindow = () => !quitting && window === mainWindow &&
      !window.isDestroyed() && !window.webContents.isDestroyed() &&
      window.webContents.session === rendererSession &&
      isTrustedRendererUrl(window.webContents.getURL(), runtime.origin);
    const assertCurrent = async (postcheck = false) => {
      diagnosticStage = postcheck ? "approval_postcheck" : "owner_identity";
      if (!sameWindow() || signal.aborted)
        throw new Error("friend_stream_agent_owner_changed");
      const account = await resolveActiveDesktopAccount(runtime,
        rendererSession, AbortSignal.timeout(5_000));
      if (account.accountType !== "user" || account.profileId !== request.profileId)
        throw new Error("friend_stream_agent_owner_changed");
      const identityResponse = await personalMcpP1AuthenticatedLoopbackFetch(
        new URL("/api/account/session/native-identity", runtime.origin),
        account.sessionId, { method: "GET", cache: "no-store",
          credentials: "include", headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(5_000) }, runtime.secret);
      const owner = identityResponse.ok ? parsePersonalMcpRegistrationAccount(
        await identityResponse.json().catch(() => null)) : null;
      if (!owner || owner.profileId !== request.profileId ||
          owner.sessionId !== account.sessionId)
        throw new Error("friend_stream_agent_owner_changed");
      await createPersonalMcpP1NativeContextReader({
        profileId: owner.profileId, sessionId: owner.sessionId,
        auth0Subject: owner.auth0Subject,
        deviceId, installationId: desktopPersonalMcpInstallationId(deviceId),
        serviceOrigin: runtime.origin, desktopSecret: runtime.secret,
        serviceEpoch: runtime.personalMcpServiceEpoch,
      })();
      if (!postcheck) diagnosticStage = "approval_and_grant";
      const response = await personalMcpP1AuthenticatedLoopbackFetch(
        new URL("/api/desktop/setup-contract/requests", runtime.origin),
        owner.sessionId, { method: "GET", cache: "no-store",
          credentials: "include", headers: { Accept: "application/json",
            Origin: runtime.origin }, signal: AbortSignal.timeout(5_000) },
        runtime.secret);
      const body = response.ok ? await response.json().catch(() => null) : null;
      const approved = approvedContractFriendSource({
        body, requestId: request.requestId, sourceRef,
        profileRef: owner.profileId, deviceRef: deviceId,
        executableSha256: packageIdentity.executableSha256,
        packageSha256: packageIdentity.packageSha256, nowMs: Date.now(),
        expectedConnectionKind: "personal_stdio",
        verifiedPrivateUpdate: false, verifiedSignedUpdate: false,
      });
      if (approved?.agentControl !== "start_stop" ||
          !grants.list(owner.profileId, "friends").some(grant =>
            grant.contractRequestId === request.requestId &&
            grant.contractPurpose === "friends" &&
            grant.sourceRef === sourceRef &&
            grant.expiresAt !== undefined &&
            Date.parse(grant.expiresAt) <= approved.expiresAtMs))
        throw new Error("friend_stream_agent_contract_changed");
      if (!sameWindow() || signal.aborted)
        throw new Error("friend_stream_agent_owner_changed");
      return { owner, approved };
    };
    const { owner, approved: initialApproval } = await assertCurrent();
    const binding = JSON.stringify([request.profileId, request.accountSessionId,
      request.deviceId, request.requestId, sourceRef, request.action,
      request.expectedRevision ?? null]);
    const audience = [...initialApproval.audienceProfiles].sort().join("\u0000");
    for (const [key, entry] of delegatedFriendIdempotency)
      if (entry.expiresAtMs <= Date.now()) delegatedFriendIdempotency.delete(key);
    const previous = delegatedFriendIdempotency.get(request.idempotencyKey);
    if (previous && (previous.binding !== binding || previous.audience !== audience))
      throw new Error("friend_stream_agent_idempotency_conflict");
    const readPublisherState = async () => {
      const response = await rendererSession.fetch(
        `${runtime.origin}/api/agi/friends-parties/streams/publisher-state`, {
          method: "GET", cache: "no-store", credentials: "include",
          headers: { Accept: "application/json", Origin: runtime.origin },
          signal: AbortSignal.timeout(5_000),
        });
      const body = response.ok ? await response.json().catch(() => null) : null;
      if (!body || body.schema !== "helix.friend_stream.response.v1" ||
          body.ok !== true)
        throw new Error("friend_stream_agent_postcondition_unavailable");
      if (body.publisher === null) return null;
      const state = body.publisher as Record<string, unknown> | undefined;
      const source = friendStreamSourceSchema.safeParse(state?.source);
      const selectedAudience = friendStreamSelectedAudienceSchema.safeParse(state?.audience);
      if (!state || state.schema !== "helix.friend_stream.publisher_state.v1" ||
          state.publisher_id !== owner.profileId ||
          typeof state.revision !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(state.revision) ||
          state.installation_id !== grants.deviceRef ||
          state.session_is_current !== true ||
          typeof state.lease_expires_at !== "string" ||
          Date.parse(state.lease_expires_at) <= Date.now() ||
          !source.success || !selectedAudience.success)
        throw new Error("friend_stream_agent_postcondition_invalid");
      return { revision: state.revision, source: source.data,
        audience: selectedAudience.data };
    };
    const matchesApprovedScope = (state: NonNullable<Awaited<ReturnType<typeof readPublisherState>>>) =>
      state.source.ref === sourceRef &&
        state.source.kind === "codex" &&
        state.audience.profiles.length === initialApproval.audienceProfiles.length &&
        state.audience.profiles.every(profile =>
          initialApproval.audienceProfiles.includes(profile));
    const matchesApproved = (state: Awaited<ReturnType<typeof readPublisherState>>,
      revision: string | undefined) => Boolean(state && revision &&
        state.revision === revision && matchesApprovedScope(state));
    if (previous) {
      diagnosticStage = "publisher_state_before";
      const preview = await readPublisherState();
      if (request.action === "start" ?
          !matchesApproved(preview, previous.result.revision) :
          preview !== null)
        throw new Error("friend_stream_agent_idempotency_stale");
      return previous.result;
    }
    const dispatch = () => {
      dispatched.command = { schema: "casimir.desktop.friend_stream_agent_command.v1",
        commandId: randomUUID(), requestId: request.requestId,
        action: request.action,
        ...(request.expectedRevision ? { expectedRevision: request.expectedRevision } : {}) };
      diagnosticStage = "renderer_command";
      return sendFriendAgentCommand(window, dispatched.command, signal);
    };
    let ack: FriendStreamAgentAck;
    if (request.action === "start") {
      diagnosticStage = "publisher_state_before";
      ack = await dispatchFriendStreamStartAfterPreflight({
        readPublisherState, isApprovedPublisher: matchesApprovedScope, dispatch });
    } else ack = await dispatch();
    if (ack.status === "started" && ack.revision)
      rollback = { runtime, sessionId: owner.sessionId, revision: ack.revision,
        installationId: grants.deviceRef };
    if (ack.status === "already_started") alreadyStartedUnverified = true;
    if (ack.status === "failed" ||
        request.action === "start" &&
          (!ack.active || !ack.revision ||
            ack.status !== "started" && ack.status !== "already_started") ||
        request.action === "stop" &&
          (ack.active || ack.status !== "stopped" &&
            ack.status !== "already_stopped"))
      throw new Error("friend_stream_agent_renderer_denied");
    const { owner: currentOwner, approved: currentApproval } = await assertCurrent(true);
    if (currentOwner.sessionId !== owner.sessionId ||
        currentApproval.audienceProfiles.length !== initialApproval.audienceProfiles.length ||
        currentApproval.audienceProfiles.some(profile =>
          !initialApproval.audienceProfiles.includes(profile)))
      throw new Error("friend_stream_agent_owner_changed");
    diagnosticStage = "publisher_state_after";
    const currentPreview = await readPublisherState();
    if (request.action === "start" ?
        !matchesApproved(currentPreview, ack.revision) :
        currentPreview !== null)
      throw new Error("friend_stream_agent_postcondition_mismatch");
    const result = { status: ack.status, active: ack.active,
      ...(ack.revision ? { revision: ack.revision } : {}) };
    if (delegatedFriendIdempotency.size >= 64)
      delegatedFriendIdempotency.delete(delegatedFriendIdempotency.keys().next().value!);
    delegatedFriendIdempotency.set(request.idempotencyKey, { binding, audience,
      expiresAtMs: currentApproval.expiresAtMs, result });
    rollback = null;
    alreadyStartedUnverified = false;
    return result;
  } catch (error) {
    const command = dispatched.command;
    if (command?.action === "start" && ownerWindow)
      sendFriendAgentCancel(ownerWindow, command);
    const target = rollback;
    try {
      return await failDelegatedFriendStart({ cause: error,
        // A renderer may have committed /start before its ACK was lost. Without
        // an exact revision to retire, its active state remains uncertain.
        alreadyStarted: unverifiedDelegatedFriendStart({
          commandDispatched: command?.action === "start",
          exactNewRevisionKnown: Boolean(target),
          alreadyStarted: alreadyStartedUnverified,
        }),
        // Exact revision/session/installation retirement is safe even if a newer
        // publisher replaced this one. The server rejects a mismatched revision.
        ...(target ? { retireNewRevision: () => personalMcpP1AuthenticatedLoopbackFetch(
          new URL("/api/agi/friends-parties/streams/retire", target.runtime.origin),
          target.sessionId, { method: "POST", cache: "no-store",
            headers: { Accept: "application/json", "Content-Type": "application/json",
              Origin: target.runtime.origin },
            body: JSON.stringify({ revision: target.revision,
              installation_id: target.installationId }),
            signal: AbortSignal.timeout(5_000) }, target.runtime.secret) } : {}) });
    } catch (failure) {
      if (failure instanceof Error && (
          failure.message === "friend_stream_agent_rollback_unconfirmed" ||
          failure.message === "friend_stream_agent_active_unverified"))
        throw failure;
      if (request.action !== "start") throw failure;
      throw new DesktopFriendStreamDiagnosticError(diagnosticStage,
        friendStreamAgentDiagnosticCode(failure),
        command ? "revision_retired" : "not_dispatched");
    }
  } finally {
    delegatedFriendCommandInFlight = false;
  }
}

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

type RestoreSubscriberReviews = (account:ActiveDesktopAccount)=>void;
const registerDesktopIpc = (
  runtime: DesktopRuntime,
  codexIntegration: Awaited<ReturnType<typeof inspectCodexPluginIntegration>>,
  tunnelController: DesktopMcpTunnelController,
): RestoreSubscriberReviews => {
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
  let cappedVoiceStop: AbortController | null = null;
  let requestCappedVoiceStop: (() => Promise<boolean>) | undefined;
  let cappedVoiceStopTimer: ReturnType<typeof setTimeout> | undefined;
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
    const continuationLedger = approvedScope.persistBudget
      ? openResponsesContinuationLedger(privateUserData, {
          requestId: approvedScope.requestId, profileRef: account.profileId,
          deviceRef: localDeveloperDevice.deviceId,
          maximumMicros: approvedScope.maximumMicros, maxCalls: 5_000,
          rateRevision: approvedScope.rate.revision,
          expiresAtMs: approvedScope.expiresAtMs,
        }) : null;
    if (approvedScope.persistBudget && !continuationLedger)
      return responsesNotReady("continuation_ledger_unavailable");
    const grantClaim = approvedScope.persistBudget ? null :
      claimSetupContractResponsesGrant(privateUserData,
        approvedScope.requestId);
    if (!approvedScope.persistBudget && !grantClaim)
      return responsesNotReady("grant_claim_unavailable");
    const expiresAtMs = Math.min(approvedScope.expiresAtMs,
      continuationLedger?.expiresAtMs ?? approvedScope.expiresAtMs);
    const remainingMs = expiresAtMs - Date.now();
    if (remainingMs < 60_000) {
      continuationLedger?.close();
      grantClaim?.rollbackIfUnissued();
      return responsesNotReady("approved_lifetime_too_short");
    }
    const granted = runtime.providerCredentialBroker.authorizeResponsesActionSession({
      requesterRef, ownerSessionId: account.sessionId,
      model: RESPONSES_ACTION_PILOT_MODEL,
      lifetimeMs: remainingMs, expiresAtMs, maxCalls: 5_000,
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
          requesterRef, account.sessionId, true);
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
  ipcMain.handle(DESKTOP_FRIEND_STREAM_AGENT_ACK_CHANNEL, (event, value: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || event.sender !== mainWindow.webContents ||
        event.senderFrame !== mainWindow.webContents.mainFrame || quitting)
      throw new Error("friend_stream_agent_ack_sender_untrusted");
    const parsed = friendStreamAgentAckSchema.safeParse(value);
    if (!parsed.success) throw new Error("friend_stream_agent_ack_invalid");
    const ack = parsed.data;
    const pending = pendingFriendAgentAcks.get(ack.commandId);
    if (!pending || pending.window !== mainWindow ||
        pending.requestId !== ack.requestId || pending.action !== ack.action)
      throw new Error("friend_stream_agent_ack_unexpected");
    pending.resolve(ack);
    return { accepted: true };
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
  type MirrorTarget = { taskId: string; bindingEpoch: number };
  const pendingMirrorTargets = new WeakMap<Session, Map<string, Promise<MirrorTarget>>>();
  const resolveMirrorTargetForOwner = async (rendererSession: Session, bindingId: string,
    chatId: string, sharePending = false) => {
    const readCookie = () => readActiveDesktopSessionCookie(() => rendererSession.cookies.get({
      url: runtime.origin, name: "helix_session",
    }));
    const ownerSessionId = await readCookie();
    const key = JSON.stringify([ownerSessionId, bindingId, chatId]);
    let pending = pendingMirrorTargets.get(rendererSession);
    if (!pending) pendingMirrorTargets.set(rendererSession, pending = new Map());
    const requests = pending;
    let request = sharePending ? requests.get(key) : undefined;
    if (!request) {
      request = (async (): Promise<MirrorTarget> => {
        let response: Awaited<ReturnType<Session["fetch"]>>;
        try {
          response = await rendererSession.fetch(`${runtime.origin}/api/account/session/agent-connections/reasoning-bindings/${encodeURIComponent(bindingId)}/codex-mirror-target`, {
            method: "POST", cache: "no-store", credentials: "include",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ helix_conversation_id: chatId, approve_visible_transcript_read: true }),
            signal: AbortSignal.timeout(20_000),
          });
        } catch { throw new Error("codex_mirror_target_transport_unavailable"); }
        const body = await response.json().catch(() => null) as Record<string, unknown> | null;
        if (!response.ok) throw mirrorTargetFailure(response.status, body);
        const taskId = codexMirrorTaskFromOwnerGrant(body, bindingId);
        if (typeof body?.binding_epoch !== "number" || !Number.isSafeInteger(body.binding_epoch) || body.binding_epoch < 1)
          throw new Error("codex_mirror_target_epoch_invalid");
        return { taskId, bindingEpoch: body.binding_epoch };
      })();
      if (sharePending) {
        // Share only in-flight admission reads for the same cookie and
        // selection. Post-read checks start after the transcript read.
        request = request.finally(() => { requests.delete(key); });
        requests.set(key, request);
      }
    }
    const target = await request;
    if (await readCookie() !== ownerSessionId) throw new Error("codex_mirror_owner_grant_changed");
    return { ...target, ownerSessionId };
  };
  const resolveCodexMirrorTarget = async (rendererSession: Session, bindingId: string, chatId: string) =>
    (await resolveMirrorTargetForOwner(rendererSession, bindingId, chatId)).taskId;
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
    let ownerTarget: Awaited<ReturnType<typeof resolveMirrorTargetForOwner>> | null = null;
    let readStage: "target_before" | "reader" | "target_after" = "target_before";
    const resolveTarget = (sharePending = false) =>
      resolveMirrorTargetForOwner(rendererSession, bindingId, chatId, sharePending);
    const sameTarget = (current: Awaited<ReturnType<typeof resolveTarget>>) =>
      ownerTarget !== null && current.ownerSessionId === ownerTarget.ownerSessionId &&
      current.bindingEpoch === ownerTarget.bindingEpoch && current.taskId === ownerTarget.taskId;
    try {
      ownerTarget = await resolveTarget(true);
      const { taskId } = ownerTarget;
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
      readStage = "target_after";
      if (!sameTarget(await resolveTarget()))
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
      if (readReader && ownerResolvedTaskId && ownerTarget &&
          isRetryableCodexMirrorReadFailure(code)) {
        try {
          retryable = sameTarget(await resolveTarget()) &&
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
      } else if (code === "codex_mirror_target_transport_unavailable") {
        if (!panelMirrorPendingRead && panelMirrorReader && !panelMirrorIdleTimer)
          panelMirrorIdleTimer = setTimeout(stopPanelMirrorReader, 30_000);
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
        sourceRef: string, purpose: CodexStreamGrantPurpose) => {
        if (!runtime.setupContractPackageIdentity) return null;
        const facts = { body, requestId, sourceRef,
          profileRef: account.profileId, deviceRef: localDeveloperDevice.deviceId,
          executableSha256: runtime.setupContractPackageIdentity.executableSha256,
          packageSha256: runtime.setupContractPackageIdentity.packageSha256,
          nowMs: Date.now(),
          expectedConnectionKind: account.accountType === "user"
            ? "personal_stdio" as const : "developer_tunnel" as const,
          verifiedPrivateUpdate: account.accountType === "developer" &&
            await verifiedSelectedScopePrivateUpdate(body),
          verifiedSignedUpdate: account.accountType === "user" &&
            Boolean(runtime.signedSetupContractPackageVersion) };
        return purpose === "friends"
          ? approvedContractFriendSource(facts)
          : approvedContractDiscordSource(facts);
      };
      const activeGrants = async (purpose?: CodexStreamGrantPurpose,
        audienceProfiles?: readonly string[] | null) => {
        const grants = streamGrants.list(account.profileId, purpose)
          .filter(grant => !grant.contractRequestId || purpose !== undefined);
        if (!grants.some(grant => grant.contractRequestId)) return grants;
        const tunnel = mcpTunnelController?.getState();
        if (account.accountType === "developer" && (!tunnel?.ready ||
            tunnel.scope !== "full_helix_agent" ||
            (await localDeveloperController.invoke("inspect")).phase !== "active"))
          return grants.filter(grant => !grant.contractRequestId);
        const body = await readContractBody().catch(() => null);
        const facts = {
          body, profileRef: account.profileId,
          deviceRef: localDeveloperDevice.deviceId,
          executableSha256: runtime.setupContractPackageIdentity?.executableSha256 ?? "",
          packageSha256: runtime.setupContractPackageIdentity?.packageSha256 ?? "",
          nowMs: Date.now(), nativeReady: body !== null,
          expectedConnectionKind: account.accountType === "user"
            ? "personal_stdio" as const : "developer_tunnel" as const,
          verifiedPrivateUpdate: account.accountType === "developer" &&
            await verifiedSelectedScopePrivateUpdate(body),
          verifiedSignedUpdate: account.accountType === "user" &&
            Boolean(runtime.signedSetupContractPackageVersion),
        };
        const current = purpose === "friends"
          ? projectCurrentContractFriendGrants(grants, { ...facts, audienceProfiles })
          : filterCurrentContractDiscordGrants(grants, facts);
        return preferCurrentContractGrants(current);
      };
      const purpose = request?.purpose === "friends" || request?.purpose === "discord"
        ? request.purpose : undefined;
      if (request?.purpose !== undefined && !purpose)
        return { status: "unavailable", code: "codex_stream_purpose_invalid" };
      const boundContractRequestId = request?.contractRequestId;
      if (boundContractRequestId !== undefined &&
          (!purpose || typeof boundContractRequestId !== "string" ||
            !/^[0-9a-f-]{36}$/iu.test(boundContractRequestId)))
        return { status: "unavailable", code: "codex_stream_contract_request_invalid" };
      const sameAccount = async () => {
        const current = await streamAccount(event.sender.session);
        return current.profileId === account.profileId &&
          current.sessionId === account.sessionId &&
          current.accountType === account.accountType &&
          mainWindow && !mainWindow.isDestroyed() &&
          event.sender === mainWindow.webContents;
      };
      if (operation === "list") {
        const grants = (await activeGrants(purpose)).filter(grant =>
          boundContractRequestId === undefined ||
          grant.contractRequestId === boundContractRequestId);
        if (!(await sameAccount()))
          return { status: "unavailable", code: "codex_stream_account_changed" };
        return { status: "ready", profileRef: account.profileId,
          deviceRef: streamGrants.deviceRef, grants };
      }
      if (operation === "grant-contract") {
        const requestId = typeof request?.requestId === "string" ? request.requestId : "";
        const sourceRef = typeof request?.sourceRef === "string" ? request.sourceRef : "";
        if (!purpose) return { status: "unavailable", code: "codex_stream_contract_purpose_required" };
        if (!runtime.setupContractPackageIdentity ||
            account.accountType === "developer" &&
              (!mcpTunnelController?.getState().ready ||
               mcpTunnelController.getState().scope !== "full_helix_agent" ||
               (await localDeveloperController.invoke("inspect")).phase !== "active"))
          return { status: "unavailable", code: "codex_stream_contract_not_ready" };
        const approved = async () => {
          return currentContractSource(await readContractBody(), requestId, sourceRef, purpose);
        };
        const first = await approved();
        if (!first) return { status: "unavailable", code: "codex_stream_contract_not_current" };
        const existing = (await activeGrants(purpose))
          .find(grant => grant.sourceRef === sourceRef &&
            grant.contractRequestId === requestId);
        if (existing) {
          const currentAccount = await streamAccount(event.sender.session);
          if (currentAccount.profileId !== account.profileId ||
              currentAccount.sessionId !== account.sessionId ||
              currentAccount.accountType !== account.accountType ||
              !mainWindow || mainWindow.isDestroyed() ||
              event.sender !== mainWindow.webContents)
            return { status: "unavailable", code: "codex_stream_contract_changed" };
          return { status: "ready", profileRef: account.profileId,
            deviceRef: streamGrants.deviceRef, grant: existing };
        }
        const binary = findInstalledCodexDesktopBinary();
        if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
        const taskId = sourceRef.slice("codex-thread:".length);
        const reader = new CodexConversationReader(binary);
        try { await reader.readRecent(taskId, 3, 1); }
        finally { reader.stop(); }
        const currentAccount = await streamAccount(event.sender.session);
        const currentTunnel = mcpTunnelController?.getState();
        const second = await approved();
        const sameAudience = (left: unknown, right: unknown) =>
          Array.isArray(left) && Array.isArray(right) &&
          left.length === right.length && left.every((profile: unknown) =>
            typeof profile === "string" && right.includes(profile));
        const audienceChanged = purpose === "friends" &&
          (!second || !("audienceProfiles" in first) ||
            !("audienceProfiles" in second) ||
            !sameAudience(first.audienceProfiles, second.audienceProfiles));
        if (currentAccount.accountType !== account.accountType ||
            currentAccount.sessionId !== account.sessionId ||
            currentAccount.profileId !== account.profileId ||
            !mainWindow || mainWindow.isDestroyed() ||
            event.sender !== mainWindow.webContents ||
            account.accountType === "developer" &&
              (!currentTunnel?.ready || currentTunnel.scope !== "full_helix_agent" ||
               (await localDeveloperController.invoke("inspect")).phase !== "active") ||
            !second || Math.abs(second.expiresAtMs - first.expiresAtMs) > 30_000 ||
            audienceChanged)
          return { status: "unavailable", code: "codex_stream_contract_changed" };
        const grant = streamGrants.add(account.profileId,
          `codex://threads/${taskId}`, `Codex chat ${taskId}`, null,
          { requestId, purpose,
            expiresAt: new Date(second.expiresAtMs).toISOString() });
        return { status: "ready", profileRef: account.profileId,
          deviceRef: streamGrants.deviceRef, grant };
      }
      if (operation === "resume-read" || operation === "resume-save" || operation === "resume-clear") {
        const roomId = typeof request?.roomId === "string" ? request.roomId : "";
        if (!isCodexStreamRoomId(roomId))
          return { status: "unavailable", code: "codex_stream_resume_invalid" };
        if (operation === "resume-read") {
          const selection = streamGrants.resumeSelection(account.profileId, roomId);
          const grants = await activeGrants("discord");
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
        const grants = await activeGrants("discord");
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
      if (!streamGrants.list(account.profileId, purpose).some(grant =>
          (purpose !== undefined || !grant.contractRequestId) &&
          grantMatchesBoundRequest(grant, sourceRef, boundContractRequestId)))
        return { status: "unavailable", code: "codex_stream_grant_not_found" };
      if (operation === "revoke") {
        streamGrants.revoke(account.profileId, sourceRef, purpose ?? "manual");
        return { status: "ready", deviceRef: streamGrants.deviceRef,
          sourceRef, revoked: true };
      }
      const selectedAudience = purpose === "friends"
        ? friendStreamSelectedAudienceSchema.safeParse(request?.audience) : null;
      const audienceProfiles = purpose === "friends"
        ? selectedAudience?.success ? selectedAudience.data.profiles : null : undefined;
      if (!(await activeGrants(purpose, audienceProfiles)).some(grant =>
          grantMatchesBoundRequest(grant, sourceRef, boundContractRequestId)))
        return { status: "unavailable", code: "codex_stream_grant_not_current" };
      if (!(await sameAccount()))
        return { status: "unavailable", code: "codex_stream_account_changed" };
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) return { status: "unavailable", code: "codex_stream_reader_unavailable" };
      if (!streamReader) streamReader = new CodexConversationReader(binary);
      if (streamReaderIdle) clearTimeout(streamReaderIdle);
      const taskId = sourceRef.slice("codex-thread:".length);
      const turns = await streamReader.readRecent(taskId, 3, 1);
      const finalGrants = await activeGrants(purpose, audienceProfiles);
      if (!finalGrants.some(grant =>
          grantMatchesBoundRequest(grant, sourceRef, boundContractRequestId)) ||
          !(await sameAccount()))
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
            const grants = streamGrants.list(account.profileId, "discord")
              .filter(item => item.sourceRef === sourceRef);
            if (grants.some(grant => !grant.contractRequestId)) return true;
            if (!grants.length) return false;
            const identity = runtime.setupContractPackageIdentity;
            if (!identity) return false;
            const response = await event.sender.session.fetch(
              `${runtime.origin}/api/desktop/setup-contract/requests`, {
                method: "GET", cache: "no-store", credentials: "include",
                headers: { Accept: "application/json", Origin: runtime.origin },
                signal: AbortSignal.timeout(5_000),
              }).catch(() => null);
            const body = response?.ok ? await response.json().catch(() => null) : null;
            return filterCurrentContractDiscordGrants(grants, {
              body, profileRef: account.profileId, deviceRef: deviceId,
              executableSha256: identity.executableSha256,
              packageSha256: identity.packageSha256, nowMs: Date.now(),
              nativeReady: body !== null,
              expectedConnectionKind: "personal_stdio",
            }).length > 0;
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
      desktopAuth0Environment.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN,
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
  ipcMain.handle(DESKTOP_REMOTE_WORK_JOBS_OPEN_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await shell.openExternal("https://casimirbot.com/remote-work/pilot");
    return { opened: true };
  });
  ipcMain.handle(DESKTOP_REMOTE_WORK_APPROVAL_OPEN_CHANNEL, async (event, requestId: string) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    await shell.openExternal(remoteWorkNativeApprovalUrl(requestId));
    return { opened: true };
  });
  let spikePlayChatReader: CodexConversationReader | null = null;
  let spikePlayChatIdle: NodeJS.Timeout | undefined;
  const stopSpikePlayChatReader = () => {
    clearTimeout(spikePlayChatIdle);
    spikePlayChatReader?.stop();
    spikePlayChatReader = null;
  };
  app.once("before-quit", stopSpikePlayChatReader);
  ipcMain.handle(DESKTOP_CODEX_PLAY_CHAT_READ_CHANNEL, async (event, requestId: unknown, sessionId: unknown) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (typeof requestId !== "string" ||
        !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(requestId) ||
        typeof sessionId !== "string" || sessionId.length > 128 || quitting)
      throw new Error("codex_play_chat_request_invalid");
    const readTarget = async () => {
      const response = await event.sender.session.fetch(
        `${runtime.origin}/api/desktop/setup-contract/requests/${encodeURIComponent(requestId)}/companion/resident`, {
          method: "GET", credentials: "include", cache: "no-store",
          headers: { Accept: "application/json", Origin: runtime.origin }, signal: AbortSignal.timeout(5_000),
        });
      if (!response.ok) throw new Error("codex_play_chat_session_not_current");
      return codexPlayChatFromResidentStatus(await response.json(), sessionId);
    };
    const threadId = await readTarget();
    if (!spikePlayChatReader) {
      const binary = findInstalledCodexDesktopBinary();
      if (!binary) throw new Error("codex_play_chat_reader_unavailable");
      spikePlayChatReader = new CodexConversationReader(binary);
    }
    clearTimeout(spikePlayChatIdle);
    try {
      const turns = await spikePlayChatReader.readRecent(threadId, 3, 0);
      if (quitting || await readTarget() !== threadId) throw new Error("codex_play_chat_session_not_current");
      return turns;
    } finally {
      clearTimeout(spikePlayChatIdle);
      if (!quitting) spikePlayChatIdle = setTimeout(stopSpikePlayChatReader, 20_000);
    }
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
      const recoveryRequestId = action === "recover_goal" && extra.length === 1 &&
        typeof extra[0] === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/iu.test(extra[0])
        ? extra[0] : null;
      if ((action === "recover_goal" ? (extra.length !== 0 && !recoveryRequestId) ||
          process.platform !== "win32" : extra.length > 0) ||
          !mainWindow || event.sender !== mainWindow.webContents ||
          quitting || (action !== "inspect" && action !== "start" &&
            action !== "resume" && action !== "completion" && action !== "recover_goal"))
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
      const codexBinary = findInstalledCodexDesktopBinary();
      const stdioScript = path.join(path.dirname(process.execPath),
        "resources", "app.asar", "dist", "personal-mcp-stdio.cjs");
      const { trust, localPhase } = inspectPersonalMcpP1Build(personalP1Environment, {
        packaged: app.isPackaged,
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
        const readRecoveryTarget = async () => {
          const response = await event.sender.session.fetch(
            `${runtime.origin}/api/desktop/setup-contract/requests`, {
              method: "GET", credentials: "include", cache: "no-store",
              headers: { Accept: "application/json", Origin: runtime.origin },
              signal: AbortSignal.timeout(5_000),
            });
          if (!response.ok) throw Error("codex_goal_recovery_target_unavailable");
          return selectCodexRecoveryTarget(await response.json(), recoveryRequestId,
            { profileRef: account.profileId, deviceRef: deviceId });
        };
        const packageIdentity = runtime.setupContractPackageIdentity;
        let savedServerName: string | null = null;
        const finishReconnect = async () => {
          if (action !== "recover_goal")
            return { available: true, phase: "reconnected" } as const;
          if (!savedServerName || !packageIdentity)
            return { available: true, phase: "reconnected", recovery: "recovery_unavailable" } as const;
          // The setup inbox needs the current personal owner binding, which
          // the saved-scope registration restores on a cold start.
          const recoveryTarget = await readRecoveryTarget().catch(() => null);
          if (!recoveryTarget)
            return { available: true, phase: "reconnected",
              recovery: recoveryRequestId ? "recovery_unavailable" : "choose_chat" } as const;
          const recovery = await recoverCodexGoal({
            ...recoveryTarget, packageIdentity, serverName: savedServerName,
            assertOwnerCurrent: async () => {
              await assertOwnerStillSelected();
              const current = await readRecoveryTarget();
              if (current.threadId !== recoveryTarget.threadId ||
                  current.continuationRef !== recoveryTarget.continuationRef)
                throw Error("codex_goal_recovery_target_changed");
            },
            openExistingThread: async threadId => { await shell.openExternal(`codex://threads/${threadId}`); },
            connect: () => connectCodexRecoveryProxy(codexBinary!),
            quitDesktop: quitInstalledCodexDesktop,
            waitForOwnerQuit: async () => {
              const ownerWindow = BrowserWindow.fromWebContents(event.sender);
              if (!ownerWindow || ownerWindow.isDestroyed()) return "unavailable";
              const controller = new AbortController();
              try {
                const cancelled = dialog.showMessageBox(ownerWindow, {
                  type: "info",
                  title: "Reconnect Codex",
                  message: "Quit Codex to reopen this chat",
                  detail: "In Codex, choose File → Quit ChatGPT (Ctrl+Q). Leave CasimirBot open. It will wait up to 90 seconds for Codex to quit, then open your saved chat.",
                  buttons: ["Cancel"],
                  defaultId: 0,
                  cancelId: 0,
                  signal: controller.signal,
                }).then(() => "quit_required" as const);
                return await Promise.race([
                  quitInstalledCodexDesktop({ waitForOwner: true, signal: controller.signal }),
                  cancelled,
                ]);
              } finally {
                controller.abort();
              }
            },
          });
          return { available: true, phase: "reconnected", recovery } as const;
        };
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
            savedServerName = registered.serverName;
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
        if (recovered === "reconnected") return await finishReconnect();
        if (action === "resume" || action === "recover_goal") {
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
          return await finishReconnect();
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
          onClaimVerified: () => { approvalStage = "local_grant"; },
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
  const subscriberIdentity = (session: Session) => readSubscriberDesktopIdentity(
    () => readActiveDesktopSessionCookie(() => session.cookies.get({url: runtime.origin, name: "helix_session"})),
    () => resolveActiveDesktopAccount(runtime, session, AbortSignal.timeout(20_000), 20_000));
  const readSubscriberStatus = async (account: ActiveDesktopAccount, endpoint: string, timeout = 2500, roomProgress=false) => {
    try {
      const response = await personalMcpP1AuthenticatedLoopbackFetch(
        new URL(endpoint, runtime.origin), account.sessionId, {
          method: "GET", cache: "no-store", credentials: "include",
          signal: AbortSignal.timeout(timeout), headers: { Accept: "application/json",
            ...(roomProgress && {[roomProgressHeader]:"1",[roomAttemptsHeader]:"2",[roomUnsettledHeader]:"1",
              [roomSubjectWorkHeader]:"2",[roomSubjectRevisionHeader]:"1",[roomStrategyHeader]:"1",[roomChangeHeader]:"1"}) },
        }, runtime.secret, timeout);
      return { status: response.status, body: await response.json() as unknown };
    } catch { return null; }
  };
  const readSubscriberAccountStatus = async (account: ActiveDesktopAccount, timeout?: number) => {
    const status = await readSubscriberStatus(account, "/api/account/session", timeout);
    return status?.status === 200 ? status.body : null;
  };
  const checkRoomAccess = (session: unknown, account: ActiveDesktopAccount, timeout: number) =>
    checkSubscriberSpikeRooms(session, account,
      subscriberRehearsal ? null : () => readSubscriberStatus(account, DESKTOP_AUTH0_ROOM_CONNECTION_STATUS_PATH, timeout));
  const subscriberRoomReadiness = async (account: ActiveDesktopAccount, timeout: number) =>
    checkRoomAccess(await readSubscriberAccountStatus(account, timeout), account, timeout);
  const observeSubscriberCapabilities = async (
    account: ActiveDesktopAccount, conversation: string, verifyHosted: boolean,
  ): Promise<{ readiness: SubscriberCapabilityReadiness; roomBlocker: Awaited<ReturnType<typeof checkRoomAccess>> }> => {
    const selected = inspectDesktopMinecraftIntegratedWorld({
      userDataPath: app.getPath("userData"), ownerProfileId: account.profileId,
    });
    const directory = selected.gameDirectory && selected.worldFolder
      ? path.join(selected.gameDirectory, "saves", selected.worldFolder) : null;
    const [accountSession, friends, jobs, pairing, fabric] = await Promise.all([
      readSubscriberAccountStatus(account, verifyHosted ? 15_000 : undefined),
      readSubscriberStatus(account, "/api/agi/friends-parties"),
      readSubscriberStatus(account, `${REMOTE_WORK_API}/spike-bounties/access`),
      readSubscriberStatus(account, "/api/account/session/agent-connections/reasoning-bindings/current?" +
        new URLSearchParams({ helix_conversation_id: conversation })),
      directory ? readStorageDiscoveryReadiness(directory) : null,
    ]);
    const roomBlocker = verifyHosted ? await checkRoomAccess(accountSession, account, 15_000)
      : readSubscriberRoomReadiness(accountSession, account);
    const observedAtMs = Date.now();
    const roomDetails = {
      subscriber_hosted_authorization_required: "Open Rooms and choose Authorize room service for this account.",
      subscriber_readiness_unavailable: "Could not check Rooms for this account.",
      subscriber_room_opt_in_required: "Rooms are available. Turn on Rooms to use room chat and sharing.",
      subscriber_room_pilot_required: "Rooms are unavailable for this profile in the current installation.",
    };
    const link = runtime.managedAiDeviceLinkClient.inspect(account.profileId);
    const checks = projectSubscriberProgramReadiness({
      account, accountSession, conversation, friends, jobs, pairing, observedAtMs,
      windowPreviewInstalled: windowPreviewCaptureEnabled,
      agentLink: link.phase !== "linked" ? link.phase
        : !link.expiresAt || !(Date.parse(link.expiresAt) > observedAtMs) ? "unlinked"
        : link.managedTextAuthorized ? "linked" : "text_approval_required",
    });
    checks.push({
      capability: "shared_room", source: "account_policy", observed_at_ms: observedAtMs,
      status: roomBlocker === "subscriber_readiness_unavailable" ? "unknown" : roomBlocker ? "setup_required" : "observed",
      detail: roomBlocker ? roomDetails[roomBlocker] : verifyHosted && !subscriberRehearsal
        ? "Room coordination is authorized. Minecraft source access is checked separately."
        : "Rooms are enabled locally. Hosted authorization has not been checked.",
    }, {
      capability: "minecraft_game", source: "desktop", observed_at_ms: observedAtMs,
      status: directory ? "observed" : "setup_required",
      detail: directory ? "A singleplayer save is selected for this account."
        : subscriberStorageReviewFailures.minecraft_world_setup_required,
    });
    if (!fabric) checks.push({ capability: "companion_resident_session", source: "environment_adapter",
      status: "unknown", detail: "No recent matching Fabric survey. Open the selected world with Spike, then review the chests." });
    else if (fabric.state === "blocked") checks.push({
      capability: "companion_resident_session", source: "environment_adapter", status: "setup_required",
      observed_at_ms: fabric.observedAt, detail: subscriberStorageReviewFailures[fabric.reason],
    });
    else checks.push({ capability: "companion_resident_session", source: "environment_adapter",
      status: fabric.eligibleChestCount < 2 ? "setup_required" : "observed", observed_at_ms: fabric.observedAt,
      detail: fabric.eligibleChestCount < 2
        ? `Fabric saw ${fabric.eligibleChestCount} eligible chests. Check that two ordinary single chests have clear approaches.`
        : `Fabric saw ${fabric.eligibleChestCount} eligible nearby chests. A fresh review still checks the exact targets before moving items.`,
    });
    return { readiness: { checks }, roomBlocker };
  };
  const requiresSignIn = (error: unknown) => error instanceof Error &&
    error.message === "mcp_tunnel_active_account_session_required";
  ipcMain.handle(DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL,
    async (event, action: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !["inspect", "start", "check", "disconnect"].includes(String(action)))
        return { phase: "unavailable", detail: "Invalid device-connection request." };
      let account: ActiveDesktopAccount;
      try { account = await subscriberIdentity(event.sender.session); }
      catch (error) { return { phase: "unavailable", detail: requiresSignIn(error)
        ? "Sign in to this harness profile first." : "Account verification is temporarily unavailable. Check the connection again." }; }
      const client = runtime.managedAiDeviceLinkClient;
      if (action === "start") return client.start(account.profileId);
      if (action === "check") return client.check(account.profileId);
      if (action === "disconnect") return await client.disconnect(account.profileId);
      return client.inspect(account.profileId);
    });
  const companionField=new SubscriberCompanionField();
  const gameChat=new SpikeGameChat();
  const plannerCheck=new PrivateSpikePlannerCheck();
  const subscriberTranscript: SubscriberAgentTranscript = new SubscriberAgentTranscript(app.getPath("userData"), safeStorage, () => {
    const contents = mainWindow?.webContents;
    if (contents && !contents.isDestroyed() && isTrustedRendererUrl(contents.getURL(), runtime.origin))
      contents.send(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL);
  }, subscriberRehearsal, profile => {
    const selected = inspectDesktopMinecraftIntegratedWorld({userDataPath:app.getPath("userData"),ownerProfileId:profile});
    return selected.gameDirectory && selected.worldFolder
      ? spikeIntegratedWorldId(path.join(selected.gameDirectory,"saves",selected.worldFolder)) : undefined;
  }, async (profile,conversation,request) => {
    const owner = mainWindow;
    if (!managedSpikeAccess || quitting || !owner || owner.isDestroyed() ||
        !isTrustedRendererUrl(owner.webContents.getURL(),runtime.origin)) return;
    // No renderer call or review action is synthesized. Only the exact saved
    // request may enter the same authenticated, metered planning path.
    await handleSubscriberChat(owner.webContents,conversation,request,profile);
  });
  // The shell may mount Window Preview several times. Only a native review can
  // create a design turn. Its layout is reused locally for this chat's receipts.
  const previewDesigns = new Map<string, {layout: SubscriberPostcardLayout; until: number}>();
  const previewReviews = new Set<string>();
  const checkSetup=setupChecks();
  let microphoneReview: { requestId: string; profileId: string; conversation: string; expires: number; fingerprint: string } | undefined;
  let microphoneCall: { requestId: string; profileId: string; abort: AbortController } | undefined;
  async function handleSubscriberChat(sender:Electron.WebContents, conversation:unknown, input:unknown,
    backgroundProfile?:string) {
    const owner = mainWindow;
    const privateChat = typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__;
    if ((!privateChat && !(desktopReleaseBuild && app.isPackaged)) ||
        !owner || owner.isDestroyed() || owner.webContents !== sender ||
        typeof conversation !== "string" || !conversation || conversation.length > 256)
      return { ok: false, code: "invalid_request" };
    const comparisonCheck=privateChat && managedSpikeAccess && backgroundProfile===undefined
      ?plannerCheckRequest.safeParse(input).data:undefined;
    // Parse only a direct IPC request, before any plan or chat wrappers are
    // unpacked. Neither a saved plan nor an Agent reply can issue an order.
    const spikeEntry=spikeChatEntry(input,{
      packaged:app.isPackaged,release:desktopReleaseBuild,managedPrivate:privateChat && managedSpikeAccess,
      trusted:isTrustedRendererUrl(sender.getURL(),runtime.origin),background:backgroundProfile!==undefined,
    });
    const gameLink=spikeEntry?.gameLink;
    const field=spikeEntry?.field;
    if(gameLink?.action==="spike_unlink"){
      const closed=isTrustedRendererUrl(sender.getURL(),runtime.origin) &&
        gameChat.unlink(sender,gameLink.profile,conversation,gameLink.link);
      return closed?{ok:true,gameLink:null}:{ok:false,code:"companion_stale"};
    }
    if(comparisonCheck?.action==="planner_check_stop"){
      return {ok:isTrustedRendererUrl(sender.getURL(),runtime.origin) &&
        plannerCheck.stop(sender,conversation,comparisonCheck)};
    }
    // A Stop for the active review is a local release only. Do this before
    // the network account lookup. Return no profile, transcript or body data.
    if(field?.action==="companion_stop"){
      const stopped=isTrustedRendererUrl(sender.getURL(),runtime.origin) &&
        await companionField.stopFromWindow(sender,conversation,input);
      return stopped?{ok:true,stopping:true}:{ok:false,code:"companion_stale"};
    }
    const followup=agentFollowup.safeParse(input).data;
    const ordinary=subscriberChatRequest.safeParse(input).success;
    if(followup?.operation==="send_followup") input={request_id:followup.request_id,prompt:followup.prompt};
    const initialObjective=initialObjectiveRequest.safeParse(input).data;
    const catalogRequest=initialObjective ?? catalogChatRequest.safeParse(input).data;
    if (catalogRequest) {
      if (backgroundProfile!==undefined || catalogRequest.conversation!==conversation || subscriberRehearsal)
        return {ok:false,code:"installation_catalog_unavailable"};
      input=catalogRequest.message;
    }
    const retain=retainPlanReply.safeParse(input).data;
    const planned = retain ?? plannedChatRequest.safeParse(input).data;
    if (planned) {
      if (backgroundProfile !== undefined || conversation!==planned.conversation || subscriberRehearsal)
        return {ok:false,code:"subscriber_plan_changed"};
      input=planned.turn;
    }
    const previewReview = typeof input === "object" && input !== null && "operation" in input &&
      input.operation === "review_postcards" && "profile" in input && typeof input.profile === "string" ? input : null;
    const activity = subscriberActivityRequest.safeParse(input).data ?? chatIndexRequest.safeParse(input).data;
    const surveyAgain = spikeSurveyAgain.safeParse(input).data;
    const comparison = compareObjectives.safeParse(input).data;
    const besidePlan = planResearchRequest.safeParse(input).data;
    const roomPlan = roomPlanCommand.safeParse(input).data;
    const plan = planCommand.safeParse(input).data;
    const ownerReply = subscriberOwnerReply.safeParse(input);
    const selectedDirection = managedSpikeAccess ? subscriberDirectionAnswer.safeParse(input).data : undefined;
    const command = managedSpikeAccess ? subscriberGuardCommand.safeParse(input).data : undefined;
    const research = command?.operation === "ask_separately" ? command : undefined;
    const statusReply = command?.operation === "reply_guard_status" ? command : undefined;
    const guardStatus = managedSpikeAccess ? subscriberGuardStatus.safeParse(input).data : undefined;
    const recheck = managedSpikeAccess ? subscriberQueuedRecheck.safeParse(input).data : undefined;
    const scheduled = selectedDirection ?? recheck ?? (managedSpikeAccess ? subscriberAfterGuard.safeParse(input).data : undefined);
    const setup=setupAction.safeParse(input).data;
    if (!privateChat && !gameLink && !field && !spikeEntry?.check && !setup && !followup && input !== "inspect" && input !== "inspect_readiness" && input !== "inspect_postcards" &&
        !plan && !comparison && !besidePlan && !roomPlan && !activity && !surveyAgain && !previewReview && !ownerReply.success && !subscriberChatRequest.safeParse(input).success)
      return { ok: false, code: "invalid_request" };
    const background = backgroundProfile !== undefined;
    if (background && scheduled?.operation !== "after_guard") return {ok:false,code:"invalid_request"};
    const current = () => subscriberIdentity(sender.session);
    let account: ActiveDesktopAccount;
    try { account = await current(); }
    catch (error) { return { ok: false, code: requiresSignIn(error) ? "subscriber_account_required" : "account_verification_unavailable" }; }
    if ((!setup && account.accountType !== "user") || (background && account.profileId !== backgroundProfile) ||
        (catalogRequest && catalogRequest.profile!==account.profileId) || (planned && planned.profile!==account.profileId))
      return { ok: false, code: "subscriber_account_required" };
    try {
      if(spikeEntry?.check){
        if(spikeEntry.check.profile!==account.profileId || !owner.isFocused() || !isTrustedRendererUrl(sender.getURL(),runtime.origin))
          return {ok:false,code:"invalid_request"};
        const world=gameChat.activeSave(sender,account.profileId,conversation) ??
          await suggestSpikeWorld(path.join(app.getPath("appData"),".minecraft","saves"));
        const setup=world?await spikeSetupEvidence(world):undefined;
        if(!setup || owner.isDestroyed() || !owner.isFocused() || !isTrustedRendererUrl(sender.getURL(),runtime.origin) ||
          !sameActiveDesktopAccountSession(account,await current()))return {ok:false};
        return {ok:true,setup};
      }
      // This private diagnostic has no world, transcript, tool or body port.
      // Bind the normal membership session even for disposable observations.
      if(comparisonCheck){
        if(comparisonCheck.profile!==account.profileId || !owner.isFocused() ||
          !isTrustedRendererUrl(sender.getURL(),runtime.origin))return {ok:false,code:"invalid_request"};
        let revoked=false;
        const leave=()=>{revoked=true;};
        const onCookie=(_event:Electron.Event,cookie:Electron.Cookie)=>{if(cookie.name==="helix_session")leave();};
        const here=()=>!revoked && !quitting && owner===mainWindow && !owner.isDestroyed() &&
          !sender.isDestroyed() && isTrustedRendererUrl(sender.getURL(),runtime.origin) &&
          !subscriberTranscript.spikeReviewBusy();
        const recheck=async()=>{
          if(!here())return false;
          const next=await current();
          return next.accountType==="user" && sameActiveDesktopAccountSession(account,next) && here();
        };
        const cookies=sender.session.cookies;
        try{
          sender.on("did-start-navigation",leave);
          cookies.on("changed",onCookie);
          const report=await plannerCheck.run({
            sender,conversation,root:app.getPath("userData"),device:runtime.managedAiDeviceLinkClient,
            current:here,recheck,
            choose:async()=>{
              if(!owner.isFocused() || !here())return;
              const pick=await dialog.showOpenDialog(owner,{title:"Select a Spike observation set or study",
                properties:["openFile"],filters:[{name:"Spike observation set",extensions:["json"]}]});
              return !pick.canceled && pick.filePaths.length===1 && here()?pick.filePaths[0]:undefined;
            },
            approve:async review=>owner.isFocused() && here() &&
              (await dialog.showMessageBox(owner,review)).response===1 && here(),
          },comparisonCheck);
          return here() && await recheck()?{ok:true,report}:{ok:false,code:"subscriber_account_required"};
        }finally{
          cookies.off("changed",onCookie);
          sender.off("did-start-navigation",leave);
        }
      }
      const selectedWorld = () => {
        const selected = inspectDesktopMinecraftIntegratedWorld({userDataPath:app.getPath("userData"),ownerProfileId:account.profileId});
        return selected.gameDirectory && selected.worldFolder
          ? path.join(selected.gameDirectory,"saves",selected.worldFolder) : undefined;
      };
      const progressScope=()=>{
        const world=selectedWorld();
        return {profile:account.profileId,conversation,session:account.sessionId,world:world && spikeIntegratedWorldId(world)};
      };
      if(field || gameLink){
        const selected=selectedWorld();
        const linked=gameChat.activeSave(sender,account.profileId,conversation);
        if((field??gameLink)?.profile!==account.profileId || !isTrustedRendererUrl(sender.getURL(),runtime.origin))
          return {ok:false,code:"minecraft_world_setup_required"};
        const linking=gameLink?.action==="spike_link";
        if(spikeEntry?.linkedOnly && field?.action==="companion_start" && !linked)
          return {ok:false,code:"spike_link_required"};
        if(linking && (!owner.isFocused() || linked))return {ok:false,code:linked?"spike_link_busy":"subscriber_fresh_review_required"};
        // The renderer never supplies a path. This temporary link leaves the sensor profile alone.
        const saves=path.join(app.getPath("appData"),".minecraft","saves");
        const suggested=linking?await suggestSpikeWorld(saves):undefined;
        const detected=suggested?await spikeSetupEvidence(suggested):undefined;
        const pick=suggested?await dialog.showMessageBox(owner,{
          title:"Link /spike",message:"Is this the world you have open?",
          detail:suggested+"\n\n"+(detected?.installed?"Matching Spike mod found. Skip installation. ":"")+
            (detected?.invited?"This save has a Spike invitation. Look for him before inviting again. ":"")+
            "Minecraft appears to have this save locked for play. Choose another folder for a different launcher or world.",
          buttons:["Cancel","Use this world","Select folder…"],cancelId:0,defaultId:0,noLink:true,
        }):undefined;
        if(pick?.response===0)return {ok:false,code:"spike_link_cancelled"};
        const picked=linking && suggested && pick?.response===1 ? {canceled:false,filePaths:[suggested]} :
          linking?await dialog.showOpenDialog(owner,{
          title:"Link /spike · Choose the open world folder inside saves",
          defaultPath:suggested?path.dirname(suggested):selected?path.dirname(selected):saves,
          properties:["openDirectory"],
        }):undefined;
        if(picked && (picked.canceled || picked.filePaths.length!==1))return {ok:false,code:"spike_link_cancelled"};
        const world=picked?.filePaths[0]??linked??selected;
        if(!world)return {ok:false,code:"minecraft_world_setup_required"};
        if(picked){
          try{inspectSpikeSaveDirectory(world);}
          catch{return {ok:false,code:"spike_pick_world"};}
        }
        const root=app.getPath("userData");
        const starting=field?.action==="companion_start";
        let revoked=false;
        const leaving=()=>{revoked=true;};
        const change=(_event:Electron.Event,cookie:Electron.Cookie)=>{
          if(cookie.name==="helix_session")leaving();
        };
        const here=()=>!revoked && !quitting && mainWindow===owner && !owner.isDestroyed() &&
          !sender.isDestroyed() && isTrustedRendererUrl(sender.getURL(),runtime.origin) &&
          selectedWorld()===selected && (linking || (linked
            ?gameChat.activeSave(sender,account.profileId,conversation)===linked
            :gameChat.activeSave(sender,account.profileId,conversation)===undefined &&
              isCurrentDesktopMinecraftWorld(root,account.profileId,world)));
        const recheck=async()=>{
          if(!here())return false;
          const fresh=await current();
          return fresh.accountType==="user" && sameActiveDesktopAccountSession(account,fresh) && here();
        };
        const target:FieldHost={profile:account.profileId,conversation,root,world:spikeIntegratedWorldId(world),ownerWindow:sender,
          vault:safeStorage,device:runtime.managedAiDeviceLinkClient,current:here,recheck,
          notify:()=>{if(here())sender.send(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL);},
          review:async(offer,goal,resume,answer,terms)=>{
            if(!starting || !here())return;
            if(terms?.direct && offer.play)return "play";
            const decision=await dialog.showMessageBox(owner,fieldDialog(offer,goal,resume,answer,terms));
            if(!here())return;
            const choice=terms && offer.play && !offer.gather && decision.response===3?4:decision.response;
            return fieldSelection(offer,choice);
          },
        };
        if(field && !starting){
          const state=await companionField.handle(target,field);
          return here()?{ok:true,field:state}:{ok:false,code:"subscriber_world_or_account_changed"};
        }
        if(!owner.isFocused() || !here())return {ok:false,code:"subscriber_fresh_review_required"};
        const cookies=sender.session.cookies;
        let roomBlocker:string|undefined;
        const detach=()=>{
          cookies.off("changed",change);
          sender.off("did-start-navigation",leaving);
        };
        // One entry for both surfaces. Only the local, paired listener can
        // supply a GameTurn. IPC data cannot select the in-game reviewer.
        const run=async(request:ObjectiveStart,turn?:GameTurn)=>{
          const release=subscriberTranscript.beginReview(account.profileId,conversation);
          if(!release)throw Error("spike_job_pending");
          try{
            const play=gameChat.playFor(sender,account.profileId,conversation,target.world);
            if(spikeEntry?.linkedOnly)checkLinkedOrder(request,!!play);
            const current=()=>(turn?turn.current():target.current()) &&
              gameChat.playFor(sender,account.profileId,conversation,target.world)===play;
            const h:FieldHost=turn?{...target,play,current,review:turn.review,progress:turn.progress}:
              {...target,play,current};
            if(!h.current() || (turn && !await recheck()))throw Error("companion_account");
            if(turn || linked)inspectSpikeSaveDirectory(world);
            else inspectSelectedMinecraftWorldDirectory(world);
            const blocker=await subscriberRoomReadiness(account,20_000);
            if(blocker){roomBlocker=blocker;throw Error(blocker);}
            if(!h.current())throw Error("companion_account");
            if(request.delivery)subscriberTranscript.assertNoPendingFieldPickup(account.profileId,conversation,target.world);
            const state=await subscriberSpikeTransfer.whileIdleForRecovery(()=>companionField.handle(h,request));
            if(!state || !await recheck())throw Error("companion_account");
            return state;
          }finally{release();}
        };
        let retained=false;
        try{
          sender.on("did-start-navigation",leaving);
          cookies.on("changed",change);
          if(field?.action==="companion_start")return {ok:true,field:await run(field)};
          if(gameLink?.action!=="spike_link")return {ok:false,code:"invalid_request"};
          if(!await recheck())throw Error("companion_account");
          inspectSpikeSaveDirectory(world);
          if(pick?.response===1 && !await worldLocked(world))return {ok:false,code:"spike_pick_world"};
          const pair=passageKey();
          const deviceLink=target.device.spikeReviewLink(account.profileId);
          const choice=await dialog.showMessageBox(owner,{
            title:"Spike · Minecraft chat",message:"Link /spike to this private Agent chat for one hour?",
            detail:"Selected Minecraft world · "+world+"\n\n"+
              (!pair?"This will create a local pairing key for the Spike mod on this PC. ":"")+
              "The matching mod must be loaded in this game. You can play solo or with one guest who opts in with /spike-guest. Only you give instructions.\n\n"+
              "Linking alone uses no allowance and permits no actions. In solo Survival the matching mod offers one Full Companion approval for this session. Your /spike and Agent orders then share 5¢ of included planning. The review shows the time and range for each order. "+
              (spikeEntry?.linkedOnly?"Custom orders require separate review. This link excludes chest deliveries.":"Custom and chest delivery requests have separate reviews.")+"\n\n"+
              "The command, public replies and status appear locally. Minecraft may save command and message history. F10 ends play. Unlink in Agent to disconnect.",
            buttons:["Cancel",pair?"Link /spike":"Pair and link /spike"],defaultId:0,cancelId:0,noLink:true,
          });
          if(choice.response!==1 || !await recheck())return {ok:false,code:"spike_link_cancelled"};
          inspectSpikeSaveDirectory(world);
          if(pick?.response===1 && !await worldLocked(world))return {ok:false,code:"spike_pick_world"};
          if(pair && !passageKey()?.equals(pair))throw Error("passage_not_paired");
          if(!pair)pairForSpikeChat();
          const link=await gameChat.connect({
            owner:sender,profile:account.profileId,conversation,world:target.world,savePath:world,setup:world===suggested?detected:undefined,
            current:()=>here() && target.device.spikeReviewLink(account.profileId)===deviceLink,
            closed:()=>{detach();target.notify();},
            submit:turn=>run(spikeChatStart(account.profileId,turn.text,companionField.status(target)),turn),
          });
          retained=true;
          target.notify();
          return {ok:true,gameLink:link};
        }catch(error){
          if(!here() || error instanceof Error && error.message==="companion_account")
            return {ok:false,code:"subscriber_world_or_account_changed"};
          if(roomBlocker)return {ok:false,code:roomBlocker,detail:fieldFailure(error)};
          if(error instanceof Error && ["spike_link_busy","spike_job_pending"].includes(error.message))
            return {ok:false,code:error.message};
          return {ok:false,code:"companion_unavailable",detail:fieldFailure(error)};
        }finally{
          if(!retained)detach();
        }
      }
      const origin=followup && progressScope();
      const followupCurrent=(target:string)=>!origin || (
        progressScope().world===origin.world && !subscriberTranscript.reviewPending(account.profileId,conversation) &&
        !subscriberSpikeTransfer.capturePlayTurn(account.profileId,conversation) &&
        subscriberTranscript.read(account.profileId,conversation).turns.at(-1)?.request.request_id===target);
      if(followup && origin){
        const turns=subscriberTranscript.read(account.profileId,conversation).turns;
        if(background || subscriberRehearsal || owner!==mainWindow || owner.isDestroyed() ||
            await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"}))!==account.sessionId ||
            !followupCurrent(followup.parent) ||
            turns.some(t=>t.request.request_id===followup.request_id) ||
            !subscriberTranscript.progress.apply(origin,turns.at(-1),followup,true))
          return {ok:false,code:"subscriber_followup_changed"};
        if(followup.mode==="steer" && followup.operation!=="send_followup"){
          const accepted=await runtime.managedAiDeviceLinkClient.steerAgentChat(account.profileId,{
            operation:"steer_active_v1",request_id:followup.request_id,parent:followup.parent,prompt:followup.prompt,
          }).catch(()=>false);
          return {ok:accepted,live:true};
        }
        if(followup.operation!=="send_followup") return {ok:true};
      }
      if (surveyAgain) {
        const world=selectedWorld();
        if (!world || subscriberRehearsal || background) return {ok:false,code:"invalid_request"};
        const live=async()=>{
          const fresh=await current();
          return fresh.accountType==="user" && sameActiveDesktopAccountSession(account,fresh) &&
            mainWindow===owner && !owner.isDestroyed() && !sender.isDestroyed() &&
            isTrustedRendererUrl(sender.getURL(),runtime.origin) && selectedWorld()===world;
        };
        const ok=await subscriberTranscript.surveyAgain(account.profileId,conversation,surveyAgain.turnId,
          account.sessionId,spikeIntegratedWorldId(world),surveyAgain.observedAt,live,
          (id,active)=>surveyStorageAgain(world,id,surveyAgain.observedAt,active));
        return ok ? {ok:true} : {ok:false,code:"subscriber_discovery_stale"};
      }
      if (plan || comparison || roomPlan || besidePlan) {
        if ((plan && (plan.profile !== account.profileId || conversation !== plan.conversation)) ||
            (roomPlan && (roomPlan.profile !== account.profileId || roomPlan.conversation !== conversation)) ||
            (comparison && comparison.profile!==account.profileId) ||
            owner.isDestroyed() || mainWindow!==owner || !isTrustedRendererUrl(sender.getURL(),runtime.origin) ||
            await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"})) !== account.sessionId)
          return {ok:false,code:"subscriber_session_changed"};
        const sameSession=async()=>{
          const fresh=await current().catch(()=>null);
          return !!fresh && !owner.isDestroyed() && mainWindow===owner &&
            isTrustedRendererUrl(sender.getURL(),runtime.origin) && sameActiveDesktopAccountSession(account,fresh);
        };
        if (besidePlan) {
          if (subscriberRehearsal || besidePlan.profile!==account.profileId || besidePlan.conversation!==conversation)
            return {ok:false,code:"invalid_request"};
          // No play preflight, guard claim, private plan context, or action lease.
          const code=await subscriberTranscript.askBesidePlan(account.profileId,conversation,besidePlan,{
            current:sameSession,
            ask:(prompt,id,history)=>runtime.managedAiDeviceLinkClient.requestAgentChatTurn(
              account.profileId,prompt,id,history,true,"contract"),
          });
          return {ok:code==="answered",code};
        }
        if (roomPlan) {
          if (subscriberRehearsal) return {ok:false,code:"invalid_request"};
          const labels=([plan,goal]:string[])=>"Saved plan · "+plan.replace(/\s+/gu," ")+"\nRoom goal · "+goal.replace(/\s+/gu," ");
          const confirmRoomReview=async(purposes:string[],other?:ReviewedOtherWork)=>{
              if (!await sameSession()) return false;
              const extra=other ? "Also share counts for this room actor’s other readable goals?\n"+
                "Other unfinished goals · "+other.other_goals+"\n"+
                "Missing outcomes · "+other.unsettled_attempts+" across "+other.goals_with_unsettled+" unfinished goals, "+
                other.canceled.unsettled_attempts+" across "+other.canceled.goals_with_unsettled+" canceled goals.\n"+
                "No other goal names, IDs or instructions are shared.\n\n" : "";
              const choice=await dialog.showMessageBox(owner,{title:"Review room progress",
                message:other?"Compare with this room goal and include other work for this actor?":"Compare your saved plan with this separate room goal?",
                detail:extra+labels(purposes)+"\n\nOne read-only turn shares the saved plan, limits, milestones, completion checks, "+
                  "activity counts and linked chat cost with the hosted agent. It also shares the room goal preview, "+
                  "revision, status, progress and attempt counts. These can include repeated failures, whether the latest strategy cites the last failure, "+
                  "when a change was last recorded as handled and how it links to the latest strategy, "+
                  "milestones proposed and checks gained or lost since that revision, and unsettled attempts by milestone status, recovery and shared tool use. These records may describe different actors. "+
                  "No transcripts, tools or jobs. The assessment is saved locally. Up to $"+
                  (subscriberAgentStepMicrosUsd/1e6).toFixed(2)+" of your included allowance is charged to this chat.",
                buttons:["Cancel",other?"Include counts and compare":"Compare"],defaultId:0,cancelId:0});
              return choice.response===1;
          };
          const result=await subscriberTranscript.roomGoals(account.profileId,conversation,roomPlan,{
            current:sameSession,
            read:endpoint=>readSubscriberStatus(account,endpoint,8000,true),
            confirm:purposes=>confirmRoomReview(purposes),
            confirmOtherWork:confirmRoomReview,
            ask:(prompt,id,history)=>runtime.managedAiDeviceLinkClient.requestAgentChatTurn(
              account.profileId,prompt,id,history,true),
          });
          if (result.code==="choices") return result;
          if (result.code==="reviewed") {
            await dialog.showMessageBox(owner,{title:"Room goal comparison",message:labels(result.purposes),
              detail:result.advice+"\n\nHistorical assessment. Saved advice may predate the breakdown of unsettled attempts. Check current activity before retrying. No actions taken.",buttons:["Close"]});
          }
          return {ok:result.code==="reviewed",code:result.code};
        }
        if (comparison) {
          if (subscriberRehearsal) return {ok:false,code:"invalid_request"};
          const labels=(purposes:string[])=>purposes.map((p,i)=>
            (i+1)+". "+p.replace(/\s+/gu," ")).join("\n");
          const result=await subscriberTranscript.compare(account.profileId,comparison,{
            confirm:async (purposes,measurements)=>{
              if (!await sameSession()) return false;
              const choice=await dialog.showMessageBox(owner,{title:"Compare saved plans",
                message:"Ask CasimirBot Agent to compare these "+purposes.length+" saved plans?",
                detail:labels(purposes)+"\n\nOne read-only turn shares the selected goals, limits, milestones, "+
                  "completion checks, activity counts, open question flags and linked chat costs with the hosted agent. "+
                  (measurements ? "It also shares these records. Provider measurements are separate from allowance charges.\n"+
                    measurements.join("\n")+"\n\n" : "")+
                  "It shares no transcripts and cannot use tools or run jobs. The comparison is saved locally. "+
                  "Up to $"+(subscriberAgentStepMicrosUsd/1e6).toFixed(2)+" of your included allowance is charged once under plan 1.",
                buttons:["Cancel","Compare plans"],defaultId:0,cancelId:0});
              return choice.response===1;
            },
            current:sameSession,
            ask:(prompt,id,history)=>runtime.managedAiDeviceLinkClient.requestAgentChatTurn(
              account.profileId,prompt,id,history,true),
          });
          if (result.code==="reviewed") {
            await dialog.showMessageBox(owner,{title:"Saved plan comparison",message:labels(result.purposes),
              detail:result.advice+"\n\nHistorical comparison. Check current activity before acting. No jobs started.",buttons:["Close"]});
          }
          return {ok:result.code==="reviewed",code:result.code};
        }
        const result=await subscriberTranscript.plan(account.profileId,conversation).execute(plan,{
          confirm:async (purpose,storage,earlier,comparison)=>{
            if (subscriberRehearsal || !await sameSession()) return false;
            const choice=await dialog.showMessageBox(owner,{title:"Review saved objective",
              message:"Ask CasimirBot Agent to assess this plan?",
              detail:"Objective: "+purpose.slice(0,160)+(purpose.length>160?"…":"")+"\n\n"+
                "One read-only turn shares the saved goal, limits, milestones and activity counts with the hosted agent. "+
                (storage ? "It also shares the last storage receipt for "+storage.item+". The survey found "+
                  storage.surveyed+" in the source and Spike moved "+storage.moved+" in "+storage.batches+
                  (storage.batches===1?" batch. ":" batches. ")+
                  (storage.requested ? "The requested quantity was "+storage.requested+". " : "") : "")+
                (earlier ? "It also shares the oldest partial delivery still flagged for a check. The survey found "+
                  earlier.surveyed+" "+earlier.item+" and Spike moved "+earlier.moved+" in "+earlier.batches+
                  (earlier.batches===1?" batch. ":" batches. ") : "")+
                (comparison ? "It also shares this comparison. "+surveyComparison(comparison)+" " : "")+
                "It reserves up to $"+(subscriberAgentStepMicrosUsd/1e6).toFixed(2)+" of your included allowance. "+
                "The Agent can suggest milestone edits for you to review. It cannot change the plan, call tools or run a job.",
              buttons:["Cancel","Review progress"],defaultId:0,cancelId:0});
            return choice.response===1;
          },
          current:sameSession,
          ask:(prompt,id,history)=>runtime.managedAiDeviceLinkClient.requestAgentChatTurn(
            account.profileId,prompt,id,history,true),
        });
        return {ok:result==="saved" || result==="reviewed",code:result};
      }
      if (activity) {
        if (activity.profile !== account.profileId || mainWindow !== owner || owner.isDestroyed() ||
            await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"})) !== account.sessionId)
          return {ok:false,code:"subscriber_session_changed"};
        if(activity.operation==="inspect_chat_index"){
          const rows=activity.conversations.flatMap(conversation=>{
            try {
              const {turns}=subscriberTranscript.read(account.profileId,conversation);
              return turns.length ? [{conversation,...summarizeChat(turns)}] : [];
            } catch { return []; }
          });
          return chatIndexResult.parse({ok:true,profile:account.profileId,rows});
        }
        const rows = activity.conversations.flatMap(id=>{
          try {
            const row = subscriberTranscript.activity(account.profileId,id,account.sessionId);
            return row ? [row] : [];
          } catch { return [{conversation:id,attention:"unavailable" as const}]; }
        });
        return subscriberActivityResult.parse({ok:true,profile:account.profileId,rows});
      }
      if (input === "inspect" || input === "inspect_postcards") {
        await subscriberTranscript.refreshOwnerStop(account.profileId,conversation,selectedWorld,async body => {
          const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
            method:"POST", redirect:"error", signal:AbortSignal.timeout(2500),
            headers:{Origin:runtime.origin,[DESKTOP_SESSION_HEADER]:runtime.secret,Cookie:`helix_session=${account.sessionId}`,
              "Content-Type":"application/json","x-casimir-spike-startup":runtime.spikeStartupSecret},
            body:JSON.stringify(body),
          });
          return response.ok ? response.json() : undefined;
        }).catch(()=>undefined);
        if (mainWindow !== owner || owner.isDestroyed() ||
            await readActiveDesktopSessionCookie(() => sender.session.cookies.get({ url: runtime.origin, name: "helix_session" })) !== account.sessionId)
          return {ok:false,code:"subscriber_session_changed"};
      }
      const scope = [account.profileId,conversation,account.sessionId] as const;
      if (command?.operation === "queue_after_guard" || command?.operation === "cancel_after_guard") {
        let confirmedBackground:{requestId:string;periodEndMs:number;receiptKey?:string;restoreReview?:boolean}|undefined;
        const review=command.operation==="queue_after_guard" && command.assess
          ? subscriberSpikeTransfer.receiptReview(account.profileId,conversation) : undefined;
        const liveJob=()=>{
          if (!review) return subscriberSpikeTransfer.queueableGuard(account.profileId,conversation);
          const current=subscriberSpikeTransfer.receiptReview(account.profileId,conversation);
          return current?.key===review.key ? current.jobId : undefined;
        };
        if (command.operation === "queue_after_guard" && command.background) {
          if (command.assess && command.planRevision===undefined) return {ok:false,code:"subscriber_plan_changed"};
          if (liveJob() !== command.prior_job_id ||
              subscriberTranscript.guardObjective(...scope)) return {ok:false,code:"subscriber_queue_changed"};
          const status = await runtime.managedAiDeviceLinkClient.cappedStatus(account.profileId).catch(()=>null);
          if (!canFundGuardPlanning(status)) return {ok:false,code:"allowance_unavailable"};
          if (owner !== mainWindow || owner.isDestroyed() ||
              await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"})) !== account.sessionId)
            return {ok:false,code:"subscriber_session_changed"};
          const strategy=command.planRevision!==undefined
            ? subscriberTranscript.plan(account.profileId,conversation).forChat(command.planRevision) : undefined;
          if (command.planRevision!==undefined && !strategy) return {ok:false,code:"subscriber_plan_changed"};
          const decision = await dialog.showMessageBox(owner,{
            title:"CasimirBot Agent",
            message:command.assess ? "Review the saved plan once when guard duty ends?" :
              "Use your membership for one planning turn after guard duty?",
            detail:(command.assess
              ? "Within one minute of guard expiry, the desktop can send this review once, even in another chat or after a restart in the same signed-in session. "
              : "The desktop can send this once while you are in another chat, or when you reopen this chat within a minute of guard expiry. ") +
              "The turn reserves $" + (subscriberAgentStepMicrosUsd / 1e6).toFixed(2) + " of provider usage. " +
              (strategy ? "Send saved plan version "+command.planRevision+" and updated activity counts to the hosted Agent. Public lookups are off. Editing the plan cancels this request. " : "") +
              (review ? "This replaces the usual hosted summary and uses historical delivery counts. No fresh chest inspection. " :
                "The desktop checks the approved chests and doorway before planning and verifies the same observations locally when the reply arrives. ") +
              (command.assess ? "Read-only assessment. The Agent may suggest milestone edits for review. It cannot change the plan, call tools or start a new job. " : "Review the result before running a job. ") +
              "F10 stops continuation.\n\n" + command.prompt,
            buttons:["Cancel","Allow one planning turn"],defaultId:0,cancelId:0,
          });
          if (decision.response !== 1) return {ok:false,code:"cancelled"};
          const after = await current().catch(()=>null);
          if (!after || !sameActiveDesktopAccountSession(account,after) || owner !== mainWindow || owner.isDestroyed() ||
              !isTrustedRendererUrl(sender.getURL(),runtime.origin)) return {ok:false,code:"subscriber_session_changed"};
          confirmedBackground = {requestId:command.request_id,periodEndMs:Date.parse(status!.periodEndsAt!),
            ...(command.assess && {restoreReview:true}),
            ...(review && {receiptKey:review.key})};
        }
        const ok = command.operation === "queue_after_guard"
          ? subscriberTranscript.queueGuardObjective(...scope,command,
              liveJob(),confirmedBackground)
          : subscriberTranscript.clearGuardObjective(account.profileId,conversation,command.request_id);
        if (ok) owner.webContents.send(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL);
        return ok ? {ok:true} : {ok:false,code:"subscriber_queue_changed"};
      }
      if (input === "inspect") {
        const guardObjective = managedSpikeAccess ? subscriberTranscript.guardObjective(...scope) : undefined;
        if (guardObjective?.background) subscriberTranscript.wakeGuardObjective(account.profileId,conversation);
        // Piggyback on this authenticated refresh. A new chat needs no
        // extra network round trip, including on each movement event.
        let companionFieldV1:ReturnType<typeof companionField.status>|undefined;
        let spikeGameLink:ReturnType<typeof gameChat.status>|undefined;
        if(spikeEntry && isTrustedRendererUrl(sender.getURL(),runtime.origin)){
          try{
            const world=gameChat.activeSave(sender,account.profileId,conversation)??selectedWorld();
            spikeGameLink=world?gameChat.status(sender,account.profileId,conversation,spikeIntegratedWorldId(world)):null;
            companionFieldV1=world?companionField.status({
              profile:account.profileId,conversation,root:app.getPath("userData"),world:spikeIntegratedWorldId(world),vault:safeStorage,
            }):null;
          }catch{/* An unreadable local episode must not break other chat history. */}
        }
        return { ok: true, ...subscriberTranscript.displayChat(account.profileId, conversation, account.sessionId),guardObjective,
          planView:subscriberTranscript.planView(account.profileId,conversation),
          research:subscriberTranscript.researchView(account.profileId,conversation),
          guardReport:managedSpikeAccess ? subscriberTranscript.guardReport(account.profileId,conversation) : undefined,
          managedSpikeAccess,companionFieldV1,spikeGameLink,
          receiptReviewJob: managedSpikeAccess ? subscriberSpikeTransfer.receiptReview(account.profileId,conversation)?.jobId : undefined,
          queueableGuard: managedSpikeAccess ? subscriberSpikeTransfer.queueableGuard(account.profileId,conversation) : undefined,
          reviewPending: subscriberTranscript.reviewPending(account.profileId, conversation),
          spikeReviewBusy: subscriberTranscript.spikeReviewBusy(account.profileId) };
      }
      if(setup){
        if(background || subscriberRehearsal)return {ok:false,code:"setup_unavailable"};
        const client=runtime.managedAiDeviceLinkClient;
        return checkSetup(setup,{
          profile:account.profileId,session:account.sessionId,conversation,
          inspect:async()=>(await observeSubscriberCapabilities(account,conversation,true)).readiness,
          reviews:async()=>{
            const response=await readSubscriberStatus(account,"/api/desktop/setup-contract/requests");
            return response?.status===200?response.body:null;
          },
          current:async()=>{
            const after=await current();
            return mainWindow===owner && !owner.isDestroyed() && !sender.isDestroyed() &&
              isTrustedRendererUrl(sender.getURL(),runtime.origin) && sameActiveDesktopAccountSession(account,after);
          },
          grant:()=>process.env.CASIMIR_SETUP_BROWSER_PREVIEW==="1"?client.previewGrant(account.profileId):undefined,
          publish:(grant,snapshot)=>client.shareSetup(account.profileId,grant,snapshot),
        });
      }
      if (input === "inspect_readiness") {
        const { readiness } = await observeSubscriberCapabilities(account, conversation, true);
        const after = await current().catch(() => null);
        if (mainWindow !== owner || owner.isDestroyed() || !after || !sameActiveDesktopAccountSession(account, after))
          return { ok: false, code: "subscriber_session_changed" };
        return { ok: true, readiness };
      }
      const previewKey = JSON.stringify([account.profileId, account.sessionId, conversation]);
      for (const [key, scope] of previewDesigns) if (scope.until <= Date.now()) previewDesigns.delete(key);
      const design = previewDesigns.get(previewKey);
      if (input === "inspect_postcards") return { ok: true, profile: account.profileId,
        rows: subscriberTranscript.preview(account.profileId,account.sessionId,conversation),
        pending: subscriberTranscript.pendingOwnerRequests(account.profileId, conversation), designUntil: design?.until,
        contractUntil: subscriberTranscript.contractPreviewUntil(account.profileId,conversation) };
      if (previewReview) {
        if (previewReview.profile !== account.profileId) return {ok:false, code:"subscriber_account_required"};
        const coveredUntil = subscriberTranscript.contractPreviewUntil(account.profileId,conversation);
        if (coveredUntil) return {ok:true, until:coveredUntil};
        if (design) return {ok:true, until:design.until};
        if (previewReviews.has(previewKey)) return {ok:false, code:"preview_review_pending"};
        previewReviews.add(previewKey);
        try {
          const choice = await dialog.showMessageBox(owner, {title:"Window Preview agent",
            message:"Start a postcard design turn for this CasimirBot Agent chat?",
            detail:"One hosted Codex turn can use up to $0.01 of your included allowance. It receives the names of the available receipt sections. For ten minutes, new jobs in this chat can use its layout. Showing and updating their receipts uses no further model calls.",
            buttons:["Cancel","Start preview agent"], defaultId:0, cancelId:0});
          if (choice.response !== 1) return {ok:false, code:"cancelled"};
          const sameOwner = async () => {
            const now = await current().catch(() => null);
            return mainWindow === owner && !owner.isDestroyed() && now && sameActiveDesktopAccountSession(account,now);
          };
          if (!await sameOwner()) return {ok:false, code:"subscriber_account_required"};
          const currentScope = subscriberTranscript.contractPreviewUntil(account.profileId,conversation);
          if (currentScope) return {ok:true, until:currentScope};
          const requestId = "capped:agent-chat-" + randomUUID();
          const prompt = "Design a Window Preview postcard for job progress, inventory observations and membership usage.";
          subscriberTranscript.start(account.profileId, conversation, {prompt, request_id:requestId});
          let receipt;
          try {
            receipt = await runtime.managedAiDeviceLinkClient.requestAgentChatTurn(account.profileId,prompt,requestId,[],true,"design");
          } catch (error) {
            const code = error instanceof ManagedAiNativeTextError ? error.code : "outcome_unconfirmed";
            subscriberTranscript.finish(account.profileId,conversation,requestId,{error:code});
            return {ok:false, code};
          }
          const until = Date.now() + 600_000;
          const active = await sameOwner();
          if (active && receipt.postcard) previewDesigns.set(previewKey, {layout:receipt.postcard, until});
          subscriberTranscript.finish(account.profileId,conversation,requestId,{receipt});
          return active && receipt.postcard ? {ok:true, until} : {ok:false, code:"preview_layout_unavailable"};
        } finally { previewReviews.delete(previewKey); }
      }
      if (input === "review_microphone") {
        const device = await runtime.managedAiDeviceLinkClient.check(account.profileId);
        if (!device.subscriberMicrophoneAuthorized || !device.managedTextAuthorized || !device.fingerprint)
          return { ok: false, code: "desktop_microphone_grant_required" };
        const decision = await dialog.showMessageBox(owner, { title: "Speak to CasimirBot Agent",
          message: "Record one spoken request for this chat?",
          detail: `Record up to ${subscriberMicrophoneSeconds} seconds from your microphone. CasimirBot sends the audio to OpenAI. The voice session can use up to $0.0125 of your included allowance. The transcript starts one separately metered agent turn in this chat. Minecraft actions still require review.`,
          buttons: ["Cancel", "Record my request"], defaultId: 0, cancelId: 0 });
        const after = await current();
        if (decision.response !== 1 || !after || !sameActiveDesktopAccountSession(account, after))
          return { ok: false, code: "cancelled" };
        const requestId = "capped:mic-" + randomUUID();
        microphoneReview = { requestId, profileId: account.profileId, conversation, expires: Date.now() + 45_000,
          fingerprint: device.fingerprint };
        return { ok: true, requestId };
      }
      if (typeof input === "object" && input !== null && "cancelMicrophone" in input) {
        if (microphoneCall?.requestId === input.cancelMicrophone && microphoneCall?.profileId === account.profileId)
          microphoneCall?.abort.abort();
        if (microphoneReview?.requestId === input.cancelMicrophone && microphoneReview?.profileId === account.profileId)
          microphoneReview = undefined;
        return { ok: true };
      }
      let microphoneCost: number | undefined;
      if (typeof input === "object" && input !== null && "pcm16" in input) {
        const body = subscriberMicrophoneRequest.safeParse(input);
        const review = microphoneReview;
        if (!body.success || !review || body.data.request_id !== review.requestId ||
            body.data.conversation !== conversation || review.conversation !== conversation ||
            review.profileId !== account.profileId || Date.now() >= review.expires ||
            review.fingerprint !== runtime.managedAiDeviceLinkClient.inspect(account.profileId).fingerprint)
          return { ok: false, code: "microphone_review_required" };
        microphoneReview = undefined;
        if (microphoneCall) return { ok: false, code: "microphone_busy" };
        const abort = new AbortController();
        microphoneCall = { requestId: review.requestId, profileId: account.profileId, abort };
        try {
          const result = await runtime.managedAiDeviceLinkClient.transcribeSubscriberMicrophone(account.profileId, { ...body.data, accept_transcript_draft: true, accept_allowance_receipt: true }, abort.signal);
          const after = await current().catch(() => null);
          if (abort.signal.aborted || !after || !sameActiveDesktopAccountSession(account, after) || mainWindow !== owner || owner.isDestroyed())
            return { ok: false, code: "outcome_unconfirmed" };
          if (result.allowance_used_micros_usd === undefined)
            return { ok: false, code: "allowance_receipt_unavailable" };
          if (!result.transcript.trim() && result.draft_transcript?.trim())
            return { ok: false, code: "review_transcript", draft: result.draft_transcript, voiceCostMicros: result.allowance_used_micros_usd };
          if (!result.transcript.trim()) return { ok: false, code: "no_final_transcript", voiceCostMicros: result.allowance_used_micros_usd };
          input = { request_id: review.requestId.replace("capped:mic-", "capped:agent-chat-"), prompt: result.transcript };
          microphoneCost = result.allowance_used_micros_usd;
        } finally { microphoneCall = undefined; }
      }
      const localTurn = scheduled ?? guardStatus ?? research ?? statusReply;
      const parsed = subscriberChatRequest.safeParse(localTurn ? { prompt:localTurn.prompt,request_id:localTurn.request_id } : ownerReply.success
        ? { prompt: ownerReply.data.prompt, request_id: ownerReply.data.request_id } : input);
      if (!parsed.success || Buffer.byteLength(parsed.data.prompt) > 4096) return { ok: false, code: "invalid_request" };
      const { prompt, request_id: requestId } = parsed.data;
      if (catalogRequest && (subscriberStatusOnly(prompt) || requestsPickupRecovery(prompt) || requestsGuardContinuation(prompt)))
        return {ok:false,code:"installation_catalog_restricted",requestId};
      const initialWorld=initialObjective ? selectedWorld() : undefined;
      const playTurnCurrent = subscriberSpikeTransfer.capturePlayTurn(account.profileId,conversation);
      const replyCurrent = () => !statusReply || subscriberTranscript.guardStatusReplyCurrent(...scope,statusReply,
        subscriberSpikeTransfer.queueableGuard(account.profileId,conversation));
      const statusCurrent = (turnId:string, phase:"preflight"|"dispatch") => !guardStatus || (playTurnCurrent &&
        subscriberSpikeTransfer.queueableGuard(account.profileId,conversation,
          phase === "preflight" ? "status_preflight" : "queue") === guardStatus.prior_job_id &&
        subscriberTranscript.read(account.profileId,conversation).turns.at(-1)?.request.request_id === turnId);
      if (guardStatus && !statusCurrent(guardStatus.prior_turn_id,"preflight"))
        return {ok:false,code:"subscriber_queue_changed",requestId};
      // Only explicit execution requests need Rooms before a paid turn.
      // Ordinary questions, including progress questions, stay available.
      const replyTo = statusReply ? statusReply.prior_turn_id : ownerReply.success && ownerReply.data.operation === "reply_to_agent"
        ? ownerReply.data.question_request_id : undefined;
      const newObjectiveAfter = recheck?.prior_turn_id ?? selectedDirection?.prior_turn_id ?? (ownerReply.success && ownerReply.data.operation === "new_objective"
        ? ownerReply.data.question_request_id : undefined);
      const timedRequest = !research && !replyTo && /^Spike timed contract:/iu.test(prompt.trimStart());
      const setupRequest = managedSpikeAccess && !research && !replyTo && (timedRequest ||
        (/\b(?:full access|agent access)\b/iu.test(prompt) && /\b(?:spike|minecraft)\b/iu.test(prompt)));
      const predecessorWorld = scheduled && selectedWorld();
      const claimed = scheduled?.operation === "after_guard" && !playTurnCurrent && !setupRequest
        ? background ? subscriberTranscript.matchingGuardObjective(...scope,scheduled,true)
          : subscriberTranscript.takeGuardObjective(...scope,scheduled) : undefined;
      if (scheduled && (playTurnCurrent || setupRequest || (scheduled.operation === "after_guard"
          ? !claimed : !subscriberTranscript.afterGuardCurrent(account.profileId,conversation,scheduled))))
        return {ok:false,code:"subscriber_queue_changed",requestId};
      const { readiness, roomBlocker } = research ? {readiness:undefined,roomBlocker:undefined}
        : await observeSubscriberCapabilities(account, conversation, timedRequest || setupRequest || !!scheduled);
      const queuedWorld = scheduled && !roomBlocker ? selectedWorld() : undefined;
      if (scheduled && (!queuedWorld || queuedWorld !== predecessorWorld)) return {ok:false,code:roomBlocker || "subscriber_queue_changed",requestId};
      const priorAccess = async (priorRequestId:string, stop=false) => {
        const world = selectedWorld();
        if (!world || (scheduled && world !== queuedWorld)) return;
        const worldId = spikeIntegratedWorldId(world);
        const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
          // Scheduled work needs an authoritative read of the prior grant.
          // Give it the same timeout as the room check, then recheck the
          // queue deadline, selected world, chest age and F10 before sending.
          method:"POST",redirect:"error",signal:AbortSignal.timeout(scheduled && !stop ? 15_000 : 2_000),
          headers:{Origin:runtime.origin,[DESKTOP_SESSION_HEADER]:runtime.secret,Cookie:`helix_session=${account.sessionId}`,
            "Content-Type":"application/json","x-casimir-spike-startup":runtime.spikeStartupSecret},
          body:JSON.stringify({profile:account.profileId,requestId:priorRequestId,worldId,
            ...(stop ? {finishAccess:"owner_stopped"} : {inspectAccess:true})}),
        });
        return response.ok ? response.json() : undefined;
      };
      if (background && (!claimed?.funding || !canFundGuardPlanning(
          await runtime.managedAiDeviceLinkClient.cappedStatus(account.profileId).catch(()=>null),claimed.funding.period_end_ms))) {
        if (subscriberTranscript.clearGuardObjective(account.profileId,conversation,requestId,"allowance") &&
            mainWindow === owner && !owner.isDestroyed() && isTrustedRendererUrl(sender.getURL(),runtime.origin))
          sender.send(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL);
        return {ok:false,code:"allowance_unavailable",requestId};
      }
      const receiptReview=managedSpikeAccess && background && claimed?.receiptKey && claimed.assess && queuedWorld && scheduled?.operation==="after_guard"
        ? await subscriberTranscript.settledReview(account.profileId,conversation,queuedWorld,scheduled.prior_job_id,
            claimed.receiptKey,priorAccess,id=>priorAccess(id,true)).catch(()=>undefined) : undefined;
      if (claimed?.receiptKey && !receiptReview) return {ok:false,code:"subscriber_queue_changed",requestId};
      const nextJob = !receiptReview && managedSpikeAccess && !research && !statusReply && !playTurnCurrent && !setupRequest
        ? await subscriberTranscript.nextSpikeJob(account.profileId,conversation,priorAccess,
            queuedWorld,recheck ? "recheck" : selectedDirection?.direction,id => priorAccess(id,true)).catch(() => undefined) : undefined;
      const predecessor=receiptReview ?? nextJob;
      const route = subscriberAgentRoute({release:desktopReleaseBuild && app.isPackaged,managedPlay:managedSpikeAccess,
        setup:setupRequest,active:!!playTurnCurrent,continuation:!!predecessor,rehearsal:subscriberRehearsal});
      if (await readActiveDesktopSessionCookie(() => sender.session.cookies.get({ url: runtime.origin, name: "helix_session" })) !== account.sessionId)
        return { ok: false, code: "subscriber_session_changed", requestId };
      if (guardStatus && !statusCurrent(guardStatus.prior_turn_id,"preflight"))
        return {ok:false,code:"subscriber_queue_changed",requestId};
      if (scheduled && ((!receiptReview && (!nextJob?.observation || (recheck && nextJob.observation.state==="ready"))) ||
          predecessor?.jobId !== scheduled.prior_job_id || !predecessor.reviewCurrent?.() || selectedWorld() !== queuedWorld ||
          !subscriberTranscript.afterGuardCurrent(account.profileId,conversation,scheduled,claimed?.referenceIds)))
        return {ok:false,code:"subscriber_queue_changed",requestId};
      if ((timedRequest || scheduled) && roomBlocker) {
        // Preserve a settled turn on transport replay even if the grant has since expired.
        const prior = subscriberTranscript.read(account.profileId, conversation).turns.find(t => t.request.request_id === requestId);
        if (prior?.request.prompt === prompt && prior.receipt && !prior.error && !prior.closed_play_reply)
          return { ok: true, receipt: prior.receipt, replayed: true };
        return { ok: false, code: roomBlocker, requestId, voiceCostMicros: microphoneCost };
      }
      // Leave a background request cancellable throughout asynchronous
      // preflight. Claim it immediately before recording the pending turn.
      if (background && (quitting || owner !== mainWindow || owner.isDestroyed() ||
          !isTrustedRendererUrl(sender.getURL(),runtime.origin) || scheduled?.operation !== "after_guard" ||
          !subscriberTranscript.takeGuardObjective(...scope,scheduled,true)))
        return {ok:false,code:"subscriber_queue_changed",requestId};
      const question = research ?? guardStatus;
      const linked = question && subscriberTranscript.linkGuardQuestion(...scope,requestId,question.prior_turn_id,
        question.operation === "ask_separately" ? {objectiveId:question.objective_id} : {statusJob:question.prior_job_id});
      if (question && !linked) return {ok:false,code:"subscriber_queue_changed",requestId};
      // Only the consumed host checkpoint can attach a saved plan to an
      // event. Recompute progress now, after the verified guard result.
      const planRevision=initialObjective ? 1 : retain ? retain.revision+1 : planned?.revision ?? claimed?.planRevision;
      const assessment=!!claimed?.assess;
      if (assessment && (!background || !claimed?.funding || planRevision===undefined)) return {ok:false,code:"subscriber_plan_changed"};
      if (planRevision!==undefined && (!route[0] || subscriberRehearsal)) return {ok:false,code:"subscriber_plan_unavailable"};
      // A typed one-turn request can share only the local service's policy-filtered
      // manifest. Keep the snapshot out of chat history and scheduled checkpoints.
      const manifest=catalogRequest && route[0] ? await readSubscriberStatus(account,installationCatalogPath) : null;
      const inventory=manifest?.status===200 ? currentInstallationCatalog(manifest.body) : undefined;
      if (catalogRequest) {
        if (!inventory) return {ok:false,code:"installation_catalog_unavailable",requestId};
        const fresh=await current().catch(()=>null);
        if (!fresh || !sameActiveDesktopAccountSession(account,fresh) || quitting || mainWindow!==owner ||
            owner.isDestroyed() || !isTrustedRendererUrl(sender.getURL(),runtime.origin))
          return {ok:false,code:"subscriber_session_changed",requestId};
      }
      if (initialObjective && initialWorld!==selectedWorld()) return {ok:false,code:"subscriber_plan_changed",requestId};
      if(followup && !followupCurrent(followup.parent)) return {ok:false,code:"subscriber_followup_changed"};
      const attempt = statusReply ? subscriberTranscript.startGuardStatusReply(...scope,statusReply) :
        subscriberTranscript.start(account.profileId, conversation, initialObjective ?? retain ?? parsed.data, microphoneCost,
        design?.layout, readiness, replyTo, newObjectiveAfter, predecessor?.jobId, nextJob?.observation,retain?.revision ?? planRevision);
      if (!attempt) return {ok:false,code:"subscriber_queue_changed",requestId};
      if (!attempt.started) return attempt.previous.receipt && !attempt.previous.error
        ? { ok: true, receipt: attempt.previous.receipt, replayed: true, closedPlayReply:!!attempt.previous.closed_play_reply }
        : { ok: false, code: attempt.previous.error ?? "outcome_unconfirmed", requestId };
      const windowCurrent = () => !quitting && mainWindow===owner && !owner.isDestroyed() &&
        isTrustedRendererUrl(sender.getURL(),runtime.origin);
      const planMatches = () => planRevision===undefined ||
        subscriberTranscript.strategyCurrent(account.profileId,conversation,requestId,planRevision,attempt.strategy?.snapshot);
      const sessionCurrent = async () => {
        try {
          return windowCurrent() &&
            await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"}))===account.sessionId &&
            windowCurrent() && planMatches();
        } catch { return false; }
      };
      const queuedTurnCurrent = () => {
        if (!windowCurrent() || selectedWorld()!==queuedWorld || !predecessor?.reviewCurrent?.()) return false;
        const latest=subscriberTranscript.read(account.profileId,conversation).turns.at(-1);
        return latest?.request.request_id===requestId && latest.prior_play_job_id===scheduled?.prior_job_id &&
          !latest.receipt && !latest.error && !latest.job;
      };
      const allowSimulator=privateChat && runtime.child.connected && route[0] && !subscriberRehearsal &&
        !statusReply && !research && !assessment && !predecessor && !scheduled && !playTurnCurrent &&
        !claimed?.funding && !inventory && !background && !attempt.readOnlyReply && !attempt.strategy && !setupRequest;
      const queuedScopeCurrent = async () => queuedTurnCurrent() && await sessionCurrent() && queuedTurnCurrent();
      let progress:ReturnType<typeof subscriberTranscript.progress.begin>|undefined;
      let receipt;
      let incomplete = false;
      try {
        // Public questions use a separate signed history. They neither sample
        // Minecraft nor wait on its guard heartbeat or take its execution lease.
        receipt = research && linked
          ? await runtime.managedAiDeviceLinkClient.requestAgentChatTurn(account.profileId,prompt,requestId,linked,true,"contract")
          : await subscriberSpikeTransfer.dispatchForChat(account.profileId, conversation, requestId, playTurnCurrent,
          async () => {
            if (!statusCurrent(requestId,"dispatch")) return;
            if (statusReply && (quitting || owner!==mainWindow || owner.isDestroyed() ||
                !isTrustedRendererUrl(sender.getURL(),runtime.origin) ||
                await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"})) !== account.sessionId ||
                (playTurnCurrent && !await playTurnCurrent(false)))) return;
            const funding=claimed?.funding && receiptReview ? {...claimed.funding,
              send_before_ms:Math.min(claimed.funding.send_before_ms,receiptReview.expiresAtMs)} : claimed?.funding;
            const dispatchOpen=()=> (!funding || Date.now()<funding.send_before_ms) &&
              (receiptReview ? !!funding && !!attempt.strategy && assessment : !!nextJob?.dispatchOpen?.());
            if (scheduled) {
              // Recheck the session after the grant lookup, inside the final
              // Stop check. No asynchronous work between that check and send.
              if (!await queuedScopeCurrent() || !await predecessor?.stillCurrent?.(queuedScopeCurrent).catch(()=>false) ||
                  !queuedTurnCurrent() || !planMatches() || !dispatchOpen()) return;
            } else if (planRevision!==undefined && !await sessionCurrent()) return;
            if (planRevision!==undefined && !subscriberTranscript.bindStrategyDispatch(account.profileId,conversation,requestId)) return;
            const history = subscriberTranscript.context(account.profileId, conversation, requestId, attempt.readOnlyReply,
              nextJob,assessment,!!receiptReview,attempt.retained,
              !background && !localTurn && !playTurnCurrent && !setupRequest ? account.sessionId : undefined,
              followup?.mode==="steer" && followup.operation==="send_followup" ? followup.parent : undefined);
            incomplete = history[0]?.role === "assistant" && history[0].content === incompleteClarificationScope;
            if (statusReply) {
              if (!attempt.readOnlyReply || history[0]?.role!=="assistant" ||
                  !(history[0].content===readOnlyReplyScope || history[0].content.startsWith(readOnlyReplyScope+"\n")) ||
                  !replyCurrent()) return;
              return runtime.managedAiDeviceLinkClient.requestAgentChatTurn(account.profileId,prompt,requestId,history,true,"contract",false);
            }
            const pickupReview = managedSpikeAccess && route[0] && route[2] && !predecessor && !playTurnCurrent &&
              !scheduled && !research && !assessment && !inventory && !funding && !incomplete &&
              !attempt.readOnlyReply && !subscriberStatusOnly(prompt,history)
              ? subscriberTranscript.pickupReviewForChat(account.profileId,conversation,requestId) : undefined;
            if (scheduled && !dispatchOpen()) return;
            if(followup && (!await sessionCurrent() || !followupCurrent(requestId))) return;
            if(!background && !scheduled && !subscriberRehearsal && route[0] && !playTurnCurrent && !research) {
              try {
                progress=subscriberTranscript.progress.begin(progressScope(),requestId, (ordinary || !!followup) &&
                  !pickupReview && !incomplete && !attempt.readOnlyReply && !attempt.strategy && microphoneCost===undefined &&
                  !subscriberTranscript.reviewPending(account.profileId,conversation));
              } catch { /* A missing display scope disables follow-ups only. */ }
            }
            return runtime.managedAiDeviceLinkClient.requestAgentChatTurn(account.profileId, assessment ? reviewPrompt(prompt) : prompt, requestId, history,
              ...route,assessment && attempt.strategy ? {...attempt.strategy.context,review_only:true}
                : attempt.strategy?.context,funding,inventory,pickupReview,allowSimulator && !pickupReview && !incomplete,
              !scheduled && !background && !incomplete && !pickupReview && !assessment && !statusReply && !research &&
                !predecessor && !funding && !playTurnCurrent && !subscriberRehearsal && route[0] ? frame=>{
                  // Record the validated frame in stream order before async renderer checks.
                  // The transcript separately authenticates the session on display.
                  progress?.panel(frame);
                  void sessionCurrent().then(current=>{
                    if(!current || !replyCurrent() ||
                        subscriberTranscript.read(account.profileId,conversation).turns.at(-1)?.request.request_id!==requestId) return;
                    sender.send(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL,{kind:"tool_activity",panelId:"project-window-preview",
                      targetId:"window-preview-result",label:"Panel activity",durationMs:5000,
                      panelWork:{frame,profile:account.profileId,conversation}});
                  }).catch(()=>{});
                } : undefined);
          });
        if(receipt?.steering && (!progress?.matchesSteer(receipt.steering) ||
            receipt.output.kind!=="final" || receipt.simulator))throw Error("subscriber_unconfirmed_steer");
        const redirected=progress?.settle();
        if(redirected && receipt?.request_id===requestId){
          subscriberTranscript.finish(account.profileId,conversation,requestId,{
            error:"subscriber_redirected",redirected_allowance_micros:receipt.allowance_used_micros_usd});
          return {ok:true,requestId};
        }
        if (!receipt) {
          const code = planRevision!==undefined ? "subscriber_plan_changed" : "subscriber_play_turn_closed";
          subscriberTranscript.finish(account.profileId, conversation, requestId, {error:code});
          return {ok:false, code, requestId};
        }
      } catch (error) {
        progress?.settle();
        const code = error instanceof ManagedAiNativeTextError ? error.code : "outcome_unconfirmed";
        subscriberTranscript.finish(account.profileId, conversation, requestId, { error: code });
        // Preserve uncertain settlement and retry policy. Only expose the
        // failure boundary, never a provider response or request contents.
        if (error instanceof ManagedAiNativeTextError && code === "outcome_unconfirmed" && !scheduled && !background) {
          if (error.httpStatus === 400) return {ok:false,code:"subscriber_chat_http_400",requestId};
          if (error.httpStatus === 503) return {ok:false,code:"subscriber_chat_http_503",requestId};
          if (!error.httpStatus && error.transportFailure) return {ok:false,code:"subscriber_chat_interrupted",requestId};
        }
        return { ok: false, code, requestId };
      }
      // Only an offer based on the optional inventory needs a second local
      // read. No new hosted call, lease or retry. Keep its usage if withheld.
      if (inventory && receipt.output.kind==="proposal") {
        const refreshed=await readSubscriberStatus(account,installationCatalogPath);
        if (!await sessionCurrent()) {
          subscriberTranscript.finish(account.profileId,conversation,requestId,{receipt},false,false,true);
          return {ok:false,code:"subscriber_plan_changed",requestId};
        }
        if (refreshed?.status!==200 || !sameCurrentInstallationCatalog(inventory,refreshed.body)) {
          subscriberTranscript.finish(account.profileId,conversation,requestId,{receipt},false,false,"installation_catalog_changed");
          return {ok:false,code:"installation_catalog_changed",requestId};
        }
      }
      const backgroundSessionLost = (background || !!statusReply) && (quitting || owner !== mainWindow || owner.isDestroyed() ||
        !isTrustedRendererUrl(sender.getURL(),runtime.origin) ||
        await readActiveDesktopSessionCookie(() => sender.session.cookies.get({url:runtime.origin,name:"helix_session"})).catch(()=>null) !== account.sessionId);
      const verifyScheduledReply = async () => {
        if (!await queuedScopeCurrent()) return false;
        // A final-shift assessment uses a historical receipt only. For a
        // surveyed turn, verify the proposal's premises before release.
        const valid=receiptReview ? await receiptReview.stillCurrent(queuedScopeCurrent) :
          await nextJob?.verifyReply?.(queuedScopeCurrent);
        return !!valid && queuedTurnCurrent() && planMatches();
      };
      const closedPlayReply = backgroundSessionLost || (!research && !!playTurnCurrent && !await playTurnCurrent()) ||
        !replyCurrent() ||
        (!!scheduled && (!await verifyScheduledReply().catch(()=>false) || !predecessor?.reviewCurrent?.()));
      // Both scheduled paths finish with a Stop check. Do not reopen a
      // session-read gap before releasing a validated reply.
      if (planRevision!==undefined && (!scheduled || closedPlayReply) && !await sessionCurrent()) {
        subscriberTranscript.finish(account.profileId,conversation,requestId,{receipt},false,false,true);
        return {ok:false,code:"subscriber_plan_changed",requestId};
      }
      if(receipt.simulator) {
        const intent=receipt.simulator;
        let text="OpenDuck was unavailable. No turn confirmed.";
        if(allowSimulator && !closedPlayReply && !incomplete && receipt.runtime==="cloud_codex_mcp" &&
            receipt.request_id===requestId && receipt.output.kind==="final" && await sessionCurrent()) {
          sender.send(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL,{kind:"user_attention",panelId:"project-window-preview",
            targetId:"window-preview-result",label:"Review the simulated turn in Window Preview",durationMs:5000});
          progress?.duck("duck_review",intent.direction);
          text=await runAgentTurn(runtime.child,account,conversation,requestId,intent.direction,progress?.duck);
        }
        receipt={...receipt,output:{kind:"final" as const,text}};
      }
      const rejectedProposal = assessment && !closedPlayReply && planRevision!==undefined
        ? subscriberTranscript.finishGuardAssessment(account.profileId,conversation,requestId,planRevision,attempt.strategy?.snapshot,receipt)
        : subscriberTranscript.finish(account.profileId, conversation, requestId,
            { receipt, ...(closedPlayReply && {closed_play_reply:true as const}) }, assessment || !!research || attempt.readOnlyReply, incomplete);
      const after = await current().catch(() => null);
      if (mainWindow !== owner || owner.isDestroyed() || !after || !sameActiveDesktopAccountSession(account, after))
        return { ok: false, code: "outcome_unconfirmed", requestId };
      return { ok: true, receipt, closedPlayReply, ...(rejectedProposal && {rejectedProposal}) };
    } catch (error) {
      return { ok: false, code: error instanceof Error && ["subscriber_agent_question_changed","subscriber_agent_question_too_long","subscriber_plan_changed","subscriber_plan_limit_too_long"].includes(error.message)
        ? error.message : "subscriber_transcript_unavailable" };
    }
  }
  ipcMain.handle(DESKTOP_SUBSCRIBER_AGENT_CHAT_CHANNEL, (event, conversation:unknown, input:unknown, ...extra:unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (extra.length) return {ok:false,code:"invalid_request"};
    return handleSubscriberChat(event.sender,conversation,input);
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
  ipcMain.handle(DESKTOP_READ_SPIKE_WORLD_PLAN_CHANNEL, async (event, ...extra: unknown[]) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    const owner = mainWindow;
    if (extra.length || !owner || owner.isDestroyed() || owner.webContents !== event.sender)
      return { ok: false, code: "invalid_request" };
    try {
      const account = await resolveActiveDesktopAccount(runtime, event.sender.session, AbortSignal.timeout(5000));
      const selected = await dialog.showOpenDialog(owner, { title: "Choose the Minecraft world where you used /spike plan",
        defaultPath: path.join(app.getPath("appData"), ".minecraft", "saves"), properties: ["openDirectory"] });
      if (selected.canceled) return { ok: false, code: "cancelled" };
      const world = selected.filePaths[0];
      inspectSelectedMinecraftWorldDirectory(world);
      const prompt = await readSpikeWorldPlan(world);
      const current = await resolveActiveDesktopAccount(runtime, event.sender.session, AbortSignal.timeout(5000));
      if (owner.isDestroyed() || mainWindow !== owner || !sameActiveDesktopAccountSession(account, current))
        return { ok: false, code: "sign_in_required" };
      return { ok: true, prompt };
    } catch { return { ok: false, code: "world_observation_unavailable" }; }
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
    ipcMain.handle(DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL, async (event, requestId: unknown, input: unknown) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      const privatePlanning = typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__;
      const useAllowance=!!input && typeof input==="object" && "useAllowance" in input && input.useAllowance===true &&
        "operation" in input && (input.operation==="spike_job_board" || input.operation==="accept_spike_job" || input.operation==="execute_spike_job");
      const hostedJobs=privatePlanning && !subscriberRehearsal && (useAllowance || process.env.CASIMIR_HOSTED_SPIKE_JOBS==="1");
      if(useAllowance && !hostedJobs)return {ok:false,code:"hosted_jobs_required"};
      const surveyOnly = !!input && typeof input === "object" && "operation" in input && input.operation === "survey_storage_for_chat";
      const chatProposal = input && typeof input === "object" &&
        Object.keys(input).sort().join(",") === "conversation,operation,turnId" &&
        "operation" in input && (surveyOnly || input.operation === "discover_storage_for_chat") &&
        "conversation" in input && typeof input.conversation === "string" && "turnId" in input && typeof input.turnId === "string"
        ? { conversation: input.conversation, turnId: input.turnId } : null;
      if (input && typeof input === "object" && "operation" in input &&
          (surveyOnly || input.operation === "discover_storage_for_chat") && (!chatProposal || requestId === "read_latest"))
        return { ok: false, code: "invalid_request" };
      const discovery = chatProposal !== null || privatePlanning && input && typeof input === "object" && Object.keys(input).length === 1 &&
        "operation" in input && input.operation === "subscriber_discovered_sort";
      const markedItem = input && typeof input === "object" && "operation" in input && input.operation === "subscriber_storage_sort" &&
        Object.keys(input).length === 2 && "item" in input && typeof input.item === "string" &&
        /^minecraft:[a-z0-9_]{1,80}$/u.test(input.item) ? input.item : undefined;
      if (!privatePlanning && (!desktopReleaseBuild || !app.isPackaged || requestId === "read_latest" ||
          (!markedItem && !chatProposal)))
        return { ok: false, code: "invalid_request" };
      const owner = mainWindow;
      if (!owner || owner.isDestroyed() || owner.webContents !== event.sender ||
          typeof requestId !== "string" || !(requestId === "read_latest" || /^capped:spike-[a-f0-9-]{36}$/u.test(requestId)))
        return { ok: false, code: "invalid_request" };
      const session = event.sender.session;
      // The installed service can pause for a local database snapshot while Minecraft is running.
      const identityTimeoutMs = 60_000;
      const current = (guardDeadline?: AbortSignal) => resolveTunnelStatusAccount(() => resolveActiveDesktopAccount(
        runtime, session, guardDeadline ?? AbortSignal.timeout(identityTimeoutMs), identityTimeoutMs,
      )).catch(error => {
        rethrowGuardDeadline(guardDeadline, error);
        throw Error("subscriber_account_recheck_unavailable");
      });
      let unfinishedReview: (() => void) | undefined;
      let releaseChatReview: (() => void) | undefined;
      let reviewProfile: string | undefined;
      const storageReviewFailure = (code: string, resultRequestId?: unknown) => {
        if (chatProposal && reviewProfile) {
          try {
            subscriberTranscript.recordStorageReviewFailure(reviewProfile, chatProposal.conversation, chatProposal.turnId, code);
          } catch { /* Keep the original native outcome if transcript storage is unavailable. */ }
        }
        return { ok: false, code, ...(typeof resultRequestId === "string" ? { requestId: resultRequestId } : {}) };
      };
      try {
        const account = await current();
        if (!account) return { ok: false, code: "sign_in_required" };
        reviewProfile = account.profileId;
        if (account.accountType !== "user") return storageReviewFailure("account_policy_blocked");
        if(privatePlanning && requestId==="read_latest" && input && typeof input==="object" &&
           "operation" in input && input.operation==="spike_job_board"){
          if(!hostedJobs)return {ok:true,authority:"local"};
          const {command}=z.object({operation:z.literal("spike_job_board"),useAllowance:z.literal(true).optional(),command:jobOwnerAction.optional()}).strict().parse(input);
          const device=runtime.managedAiDeviceLinkClient;
          const grantId=device.executionGrant(account.profileId);
          if(useAllowance && command && ((command.action==="publish" && !command.terms.funding) || command.action==="confirm"))
            return {ok:false,code:"job_allowance_changed"};
          const board=await device.exchangeSpikeJobs(account.profileId,grantId,command);
          if(useAllowance && !board.allowance)return {ok:false,code:"allowance_required"};
          const checked=await current();
          if(!checked || !sameActiveDesktopAccountSession(account,checked))return {ok:false,code:"sign_in_required"};
          return {ok:true,authority:"hosted",board};
        }
        if(privatePlanning && requestId==="read_latest" && input && typeof input==="object" &&
            "operation" in input && input.operation==="stop_spike_job"){
          const target=z.object({operation:z.literal("stop_spike_job"),id:z.string().uuid()}).strict().parse(input);
          await subscriberSpikeTransfer.stopExecution(account.profileId,target.id);
          return {ok:true};
        }
        if(privatePlanning && requestId==="read_latest" && input && typeof input==="object" &&
            "operation" in input && (input.operation==="list_spike_recoveries" || input.operation==="recover_external_spike_review")){
          const parsed=z.union([recoveryQuery,desktopRecoveryCommand]).safeParse(input);
          if(!parsed.success || owner.isDestroyed() || mainWindow!==owner)return {ok:false,code:"invalid_request"};
          const command=parsed.data;
          const assertCurrent=async()=>{
            const active=await current();
            if(!active || !sameActiveDesktopAccountSession(account,active) || active.accountType!=="user" ||
                owner.isDestroyed() || mainWindow!==owner)throw Error("subscriber_world_or_account_changed");
          };
          const link=runtime.managedAiDeviceLinkClient;
          return await subscriberSpikeTransfer.whileIdleForRecovery(async()=>{
            if(command.operation==="list_spike_recoveries"){
              const page=await link.listExternalRecoveries(account.profileId,command.after);
              await assertCurrent();
              return {ok:true,page};
            }
            const receipt=command.action==="redeliver_receipt";
            const decision=await dialog.showMessageBox(owner,{title:"Recover a Spike job",
              message:receipt?"Resend the verified result?":"Report an interrupted transfer with an unknown outcome?",
              detail:"Application "+command.applicationId+"\nJob "+command.jobId+"\n"+
                (receipt?"Only the saved receipt will be sent. ":
                  "Check that Spike has stopped. This permanently closes the review without claiming delivery. It cannot return items or stop Minecraft. ")+
                "No move or model call will be started.",
              buttons:["Cancel",receipt?"Resend receipt":"Report interruption"],defaultId:0,cancelId:0});
            if(decision.response!==1)return {ok:false,code:"cancelled"};
            const result=await link.recoverExternalReview(account.profileId,command,assertCurrent);
            await assertCurrent();
            return {ok:true,...result};
          });
        }
        if(privatePlanning && requestId==="read_latest" && input && typeof input==="object" &&
            "operation" in input && input.operation==="list_inventory_requests"){
          const query=z.object({operation:z.literal("list_inventory_requests"),after:z.string().uuid().optional()}).strict().safeParse(input);
          if(!query.success || owner.isDestroyed() || mainWindow!==owner)return {ok:false,code:"invalid_request"};
          const page=await runtime.managedAiDeviceLinkClient.listExternalInventoryRequests(account.profileId,query.data.after);
          const active=await current();
          if(!active || !sameActiveDesktopAccountSession(account,active) || active.accountType!=="user" ||
              owner.isDestroyed() || mainWindow!==owner)return {ok:false,code:"sign_in_required"};
          return {ok:true,page};
        }
        if (privatePlanning && requestId === "read_latest" && input && typeof input === "object" &&
            "operation" in input && input.operation === "retry_external_spike_receipt") {
          const retry = z.object({ operation:z.literal("retry_external_spike_receipt"),
            applicationId:z.string().uuid() }).strict().safeParse(input);
          if (!retry.success) return {ok:false,code:"invalid_request"};
          const {applicationId} = retry.data;
          const answer = await dialog.showMessageBox(owner,{ title:"Recover Spike receipt",
            message:"Resend the saved result to the same authorized application?",
            detail:"Application "+applicationId+". Only the signed result is retried. No movement or new model call.",
            buttons:["Cancel","Resend receipt"],defaultId:0,cancelId:0 });
          if (answer.response!==1) return {ok:false,code:"cancelled"};
          const active = await current();
          if (!active || !sameActiveDesktopAccountSession(account,active) || active.accountType!=="user" ||
              owner.isDestroyed() || mainWindow!==owner) return {ok:false,code:"sign_in_required"};
          const receipt=await subscriberSpikeTransfer.whileIdleForRecovery(()=>
            runtime.managedAiDeviceLinkClient.retryExternalReceipt(account.profileId,applicationId));
          return {ok:true,jobId:receipt.result?.jobId};
        }
        const execution = privatePlanning && !subscriberRehearsal && (runtime.spikeBountyRecorder || hostedJobs)
          ? jobDesktopRequest.safeParse(input).data : undefined;
        if (requestId !== "read_latest" && input && typeof input === "object" &&
            "operation" in input && (execution || discovery || input.operation === "five_cobblestone_transfer" || input.operation === "subscriber_storage_sort")) {
          if (chatProposal) {
            releaseChatReview = subscriberTranscript.beginReview(account.profileId, chatProposal.conversation);
            if (!releaseChatReview) return {ok:false, code:"spike_job_pending"};
          }
          const proposed = chatProposal && subscriberTranscript.read(account.profileId,chatProposal.conversation)
            .turns.find(turn => turn.request.request_id === chatProposal.turnId);
          if (proposed?.closed_play_reply || proposed?.error) return {ok:false,code:"subscriber_proposal_unavailable"};
          const output = proposed?.receipt?.output;
          if (surveyOnly && (output?.kind !== "proposal" || output.name !== "discover_storage_for_chat" || proposed?.queued_check))
            return {ok:false,code:"subscriber_proposal_unavailable"};
          const depositOnly = !!proposed && isPickupReview(proposed);
          const guardOnly = requestsGuardContinuation(proposed?.request.prompt ?? "");
          const newAfterStop = requestsStoppedSpike(proposed?.request.prompt ?? "");
          if (newAfterStop && (output?.kind !== "proposal" || output.name !== "propose_companion_contract"))
            return storageReviewFailure("subscriber_fresh_review_required");
          if (guardOnly && (output?.kind !== "proposal" || output.name !== "propose_companion_contract"))
            return storageReviewFailure("subscriber_guard_review_required");
          if (depositOnly && (output?.kind !== "proposal" || output.name !== "propose_companion_contract"))
            return storageReviewFailure("subscriber_pickup_review_required");
          const setupDraft = output?.kind === "proposal" && output.name === "propose_agent_access_contract" ? output.draft : undefined;
          const managedProposal = managedSpikeAccess && proposed?.receipt?.runtime === "cloud_codex_mcp";
          if (setupDraft && !(subscriberRehearsal && proposed?.receipt?.runtime === "local_rehearsal") &&
              !(managedProposal && setupDraft.companion_seconds))
            return {ok:false,code:"subscriber_setup_contract_unavailable"};
          if (setupDraft && !setupDraft.companion_seconds && chatProposal && proposed) {
            const status = await runtime.managedAiDeviceLinkClient.cappedStatus(account.profileId);
            if (status.state !== "active" || !status.localRehearsal) return {ok:false,code:"allowance_unavailable"};
            const id = chatProposal.turnId.slice("capped:agent-chat-".length);
            const selected = inspectDesktopMinecraftIntegratedWorld({userDataPath:app.getPath("userData"),ownerProfileId:account.profileId});
            const fact = setupDraft.purposes.includes("minecraft_game") && selected.gameDirectory && selected.worldFolder ?
              await readStorageDiscovery(path.join(selected.gameDirectory,"saves",selected.worldFolder)).catch(() => null) : null;
            const response = await fetch(runtime.origin+"/api/desktop/setup-contract/subscriber/setup-draft",{
              method:"POST",redirect:"error",signal:AbortSignal.timeout(40000),
              headers:{Origin:runtime.origin,[DESKTOP_SESSION_HEADER]:runtime.secret,Cookie:`helix_session=${account.sessionId}`,
                "Content-Type":"application/json","x-casimir-spike-startup":runtime.spikeStartupSecret},
              body:JSON.stringify({requestId:id,profile:account.profileId,conversation:chatProposal.conversation,
                objective:proposed.request.prompt.slice(0,240),draft:setupDraft,
                ...(fact ? {gameTarget:{worldId:fact.worldId,player:fact.ownerPlayerRef}} : {})})});
            if (!response.ok) return {ok:false,code:"subscriber_setup_contract_unavailable"};
            const record = z.object({requestId:z.literal(id)}).parse(await response.json());
            const active = await current();
            if (!active || !sameActiveDesktopAccountSession(account,active) || owner.isDestroyed()) return {ok:false,code:"sign_in_required"};
            owner.webContents.send(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL,{kind:"user_attention",panelId:"agent-access",
              targetId:"subscriber-setup-contract-review:"+record.requestId,label:"Review Agent Access purposes.",durationMs:8000});
            return {ok:true};
          }
          const worldOwner = { userDataPath: app.getPath("userData"), ownerProfileId: account.profileId };
          const previous = inspectDesktopMinecraftIntegratedWorld(worldOwner);
          let world: string;
          let chatGoal: string | undefined;
          const savedPlan=chatProposal ? subscriberTranscript.captureStoragePlan(
            account.profileId,chatProposal.conversation,chatProposal.turnId) : undefined;
          const planDetail=savedPlan ? storagePlanDetail(savedPlan.context) : "";
          if (chatProposal) {
            if (!previous.gameDirectory || !previous.worldFolder) return storageReviewFailure("minecraft_world_setup_required");
            if (!setupDraft || managedProposal) {
              const blocker = await subscriberRoomReadiness(account, identityTimeoutMs);
              if (blocker) return storageReviewFailure(blocker);
            }
            world = path.join(previous.gameDirectory, "saves", previous.worldFolder);
            chatGoal = subscriberTranscript.readStorageGoal(account.profileId, chatProposal.conversation, chatProposal.turnId);
          } else {
            const selected = await dialog.showOpenDialog(owner, { title: "Choose Spike’s open Minecraft world",
              defaultPath: path.join(previous.gameDirectory ?? path.join(app.getPath("appData"), ".minecraft"), "saves"),
              properties: ["openDirectory"] });
            if (selected.canceled) return { ok: false, code: "cancelled" };
            world = selected.filePaths[0];
          }
          inspectSelectedMinecraftWorldDirectory(world);
          let selectedForTransfer = Boolean(chatGoal);
          const shared = { directory: worldOwner.userDataPath, profile: account.profileId,
            ...(chatProposal ? { readChatMicros: () => subscriberTranscript.chatAllowanceMicros(account.profileId, chatProposal.conversation) } : {}),
            ...(subscriberRehearsal ? {localRehearsal: true as const} : {}),
            requestId, world, device: runtime.managedAiDeviceLinkClient,
            assertAccount: async (guardDeadline?: AbortSignal) => {
              // A local database snapshot can stall the service past the ordinary UI timeout.
              // Always read the live identity again before using the reviewed world.
              const active = await current(guardDeadline);
              if (!active || !sameActiveDesktopAccountSession(account, active) || active.accountType !== "user" || mainWindow !== owner || owner.isDestroyed() ||
                  (selectedForTransfer && !isCurrentDesktopMinecraftWorld(worldOwner.userDataPath, account.profileId, world)))
                throw Error("subscriber_world_or_account_changed");
            },
            selectWorld: () => {
              saveDesktopMinecraftIntegratedWorld({ ...worldOwner, worldDirectory: world });
              selectedForTransfer = true;
            },
            room: async (body: Record<string, unknown>, guardDeadline?: AbortSignal) => {
              const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
                method: "POST", redirect: "error", signal: guardDeadline ?? AbortSignal.timeout(40000),
                headers: { Origin: runtime.origin, [DESKTOP_SESSION_HEADER]: runtime.secret,
                  Cookie: `helix_session=${account.sessionId}`, "Content-Type": "application/json",
                  "x-casimir-spike-startup": runtime.spikeStartupSecret }, body: JSON.stringify(body) });
              if (!response.ok) {
                const failure = await response.json().catch(() => null);
                const known = ["account_policy_blocked", "room_forbidden", "subscriber_world_or_account_changed",
                  "subscriber_source_unavailable", "subscriber_hosted_authorization_required", "subscriber_repeat_changed",
                  "subscriber_hosted_operation_unconfirmed", "subscriber_native_review_required",
                  "subscriber_room_closed", "subscriber_room_owner_changed", "subscriber_room_authority_changed",
                  "setup_contract_request_invalid", "setup_contract_service_unavailable",
                  ...subscriberActorStartupErrors];
                throw Error(known.includes(failure?.error) ? failure.error : "subscriber_room_unavailable");
              }
              return response.json().catch(error => {
                rethrowGuardDeadline(guardDeadline, error);
                throw error;
              });
            } };
          if(execution){
            const recorder=runtime.spikeBountyRecorder;
            const hostedGrant=hostedJobs?shared.device.executionGrant(account.profileId):undefined;
            if(!recorder && !hostedGrant)return {ok:false,code:"job_unavailable"};
            const native=await openSpikeJob({
              hostedGrant,
              id:execution.id,profile:account.profileId,worldPath:world,current:shared.assertAccount,
              installationId:desktopPersonalMcpInstallationId(loadOrCreateDesktopDeviceIdentity({
                userDataPath:worldOwner.userDataPath}).deviceId),
              exchange:async action=>{
                if(hostedGrant)return shared.device.exchangeSpikeJobs(account.profileId,hostedGrant,action);
                if(!recorder)throw Error("job_unavailable");
                const response=await personalMcpP1AuthenticatedLoopbackFetch(
                  new URL(spikeJobsPath,runtime.origin),account.sessionId,{
                    method:action?"POST":"GET",signal:AbortSignal.timeout(15_000),
                    headers:{Origin:runtime.origin,"Sec-Fetch-Site":"same-origin","Content-Type":"application/json"},
                    ...(action && {body:JSON.stringify(recorder.signExecution(account.profileId,action))}),
                  },runtime.secret,15_000);
                if(!response.ok)throw Error("spike_job_changed");
                return await response.json() as SpikeJobsView;
              },
            });
            if(execution.operation==="accept_spike_job"){
              const accepted=await native.accept(async detail=>(await dialog.showMessageBox(owner,{
                title:"Accept Minecraft job",message:"Bind this job to this installation and world?",detail,
                buttons:["Cancel","Accept job"],defaultId:0,cancelId:0})).response===1);
              return accepted?{ok:true}:{ok:false,code:"cancelled"};
            }
            const review=native.review();
            const transfer=await subscriberSpikeTransfer.run({...shared,requestId:"capped:spike-"+review.attempt,
              externalReview:review,approve:async detail=>(await dialog.showMessageBox(owner,{
                title:"Spike • Accepted Minecraft job",message:"Approve one transfer with your included allowance?",
                detail,buttons:["Cancel","Approve transfer"],defaultId:0,cancelId:0})).response===1});
            return {ok:true,transfer};
          }
          const seconds = chatProposal && subscriberTranscript.proposedContractSeconds(account.profileId,chatProposal.conversation,chatProposal.turnId);
          if (chatProposal && seconds) {
            const {conversation,turnId} = chatProposal;
            const args = [account.profileId,conversation,turnId] as const;
            const proposedTurn = subscriberTranscript.read(account.profileId,conversation).turns.find(t => t.request.request_id === turnId);
            const proposedLayout = guardOnly ? undefined : proposedTurn?.receipt?.postcard ?? proposedTurn?.preview_layout;
            let reviewedLayout: SubscriberPostcardLayout | null = null;
            const result = await subscriberSpikeTransfer.run({...shared,requestId:turnId.replace("capped:agent-chat-","capped:spike-"),
              approve: async detail => {
                savedPlan?.assertCurrent("pending");
                const choice = await dialog.showMessageBox(owner,{title:"Review Spike’s timed Minecraft contract",
                  message:savedPlan ? "Check the proposed contract against your saved plan." : chatGoal!,
                  detail:detail + (planDetail ? "\n\n"+planDetail : "") + (proposedLayout ? subscriberRehearsal
                    ? "\nThe local provider supplied this test postcard layout. Its updates come from native receipts."
                    : "\nThe hosted agent designed a Window Preview postcard for this job. Showing its progress uses no additional allowance." : ""),
                  ...(proposedLayout ? {checkboxLabel:"Use agent-designed postcards for this contract",checkboxChecked:true} : {}),
                  buttons:["Cancel","Approve this contract"],defaultId:0,cancelId:0});
                reviewedLayout = choice.checkboxChecked && proposedLayout ? proposedLayout : null;
                return choice.response === 1;
              }
            },{seconds,conversation,
              assertFreshWithdrawal:target=>subscriberTranscript.assertFreshWithdrawal(...args,target),
              ...(managedProposal && !setupDraft && !guardOnly && !depositOnly && !newAfterStop && proposedTurn?.prior_play_job_id &&
                !/^Spike timed contract:\s*reattach the original Spike\b/iu.test(chatGoal ?? "") &&
                {queuedAfter:{jobId:proposedTurn.prior_play_job_id,...(proposedTurn.queued_check?.state === "ready" &&
                  {direction:proposedTurn.queued_check.selection?.direction ?? "return",
                    counts:{source:proposedTurn.queued_check.source,destination:proposedTurn.queued_check.destination}})}}),
              proposalReceivedAtMs: proposedTurn?.receipt?.runtime === "cloud_codex_mcp"
                ? proposedTurn.observed_steps?.proposal : undefined,
              recoverExpiredActor: !depositOnly && /^Spike timed contract:\s*reattach the original Spike\b/iu.test(chatGoal ?? ""),
              ...(depositOnly &&
                { pickup: subscriberTranscript.pickupForReview(...args) }),
              ...(guardOnly && { delivery: subscriberTranscript.deliveryForReview(...args) }),
              ...(newAfterStop && { stoppedRequestId: subscriberTranscript.stoppedForReview(...args) }),
              ...(subscriberRehearsal || (managedProposal && !guardOnly && !depositOnly && !newAfterStop &&
                !/^Spike timed contract:\s*reattach the original Spike\b/iu.test(chatGoal ?? "")) ? {reviewAccess: async ({worldId,player,plan,door}) => {
                const nativeRequestId = turnId.replace("capped:agent-chat-","capped:spike-");
                const common = {profile:account.profileId,requestId:nativeRequestId,worldId};
                // A new instruction can arrive during the room and inventory
                // checks. Re-read the pending turn before reserving its slot.
                if (managedProposal && proposed?.prior_play_job_id)
                  subscriberTranscript.readStorageGoal(...args);
                const stoppedRequestId = managedProposal && (setupDraft?.max_jobs ?? 1)>1
                  ? subscriberTranscript.stoppedForSetup(...args) : undefined;
                savedPlan?.assertCurrent("pending");
                const response = await shared.room({...common,proposeAccess:{conversation,objective:chatGoal!.slice(0,240),seconds,...(setupDraft ? {setup:setupDraft} : {}),
                  ...(stoppedRequestId && {stoppedRequestId, ...(chatGoal === retryPlayDraft && {failedBeforeAction:true})}),
                  ...(managedProposal && proposed?.prior_play_job_id && {previousJobId:proposed.prior_play_job_id}),
                  worldFolder:path.basename(world),player,plan,door}});
                if (managedProposal && !setupDraft && z.object({separateReview:z.literal(true)}).strict().safeParse(response).success)
                  return null;
                const opened = z.object({requestId:z.literal(nativeRequestId.slice("capped:spike-".length)),
                  revision:z.string().regex(/^[a-f0-9]{64}$/u),inherited:z.boolean().optional()}).parse(response);
                if (!opened.inherited) owner.webContents.send(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL,{
                  kind:"user_attention",panelId:"agent-access",targetId:"subscriber-setup-contract-review:"+opened.requestId,
                  label:"Review Spike’s timed job.",durationMs:8000});
                const until = Date.now()+3_600_000;
                while (Date.now()<until) {
                  await shared.assertAccount();
                  const state = await inspectSpikeAccess(() => shared.room({...common,inspectAccess:true}),
                    subscriberRehearsal,setupDraft ? undefined : opened.revision);
                  if (state) {
                    reviewedLayout = state.showPostcards ? proposedLayout ?? null : null;
                    return state;
                  }
                  await delay(1000);
                }
                throw Error("subscriber_contract_expired");
              }} : {}),
              admit:(profile,scope,deadline) => shared.device.companionContractAdmission(profile,scope,deadline),
              recheckRooms: () => subscriberRoomReadiness(account, identityTimeoutMs),
              claim:expiresAtMs => {
                savedPlan?.assertCurrent("pending");
                subscriberTranscript.claimStorageProposal(...args,reviewedLayout,expiresAtMs);
                unfinishedReview = () => subscriberTranscript.finishStorageReview(...args,"The contract ended without a verified job receipt. Check the world and membership allowance.");
              },record:facts => subscriberTranscript.recordStorageEvidence(...args,facts,spikeIntegratedWorldId(world))}).catch(error => {
                if (unfinishedReview && error instanceof Error &&
                    ["subscriber_contract_stopped","subscriber_contract_expired"].includes(error.message)) {
                  const ending = error.message === "subscriber_contract_stopped" ? "stopped" : "expired";
                  subscriberTranscript.finishStorageReview(...args,guardOnly ? `Guard duty ${ending}. No new chest move was requested.`
                    : `Spike’s contract ${ending} before a completed transfer could be verified. Check both chests and the membership balance.`);
                  unfinishedReview = undefined;
                }
                throw error;
              });
            if ("guardContinuation" in result && result.guardContinuation) {
              const summary = (result.guarding ? "Fabric confirmed Spike at the doorway. " : "Guard activation unconfirmed. ") +
                `Guard status ${result.guardContinuation.state}. No new chest moves.`;
              subscriberTranscript.finishStorageReview(...args,summary);
              unfinishedReview = undefined;
              return {ok:true,storage:result};
            }
            if (!("nativeResult" in result) || !result.nativeResult) throw Error("subscriber_move_unconfirmed");
            const native = result.nativeResult;
            const guard = native.guard;
            const localReceipt = `Fabric verified five cobblestone. Source ${guard.source_before} → ${guard.source_after}. Destination ${guard.destination_before} → ${guard.destination_after}. ` +
              (result.guarding ? "Doorway guard observed. " : "Doorway guard activation unconfirmed. ") + `Contract ${guard.state}.`;
            const {hasNextSlot, ...storage} = result;
            const reviewQueued = subscriberTranscript.hasReceiptReview(account.profileId,conversation,native.job_id);
            const summary = await finishGuardSummary(guard,hasNextSlot || reviewQueued,localReceipt,async () => {
              if (subscriberRehearsal) {
                await shared.assertAccount();
                const report=await shared.device.reportSubscriberStorageResult(account.profileId,turnId,native);
                if (report.output.kind!=="final") throw Error("cloud_native_receipt_unread");
                return report.output.text;
              }
              const outcome=await readGuardSummary({...shared,transcript:subscriberTranscript,conversation,turnId,
                assertAccount:async()=>{
                  await shared.assertAccount();
                  if (quitting || !isTrustedRendererUrl(event.sender.getURL(),runtime.origin) ||
                      await readActiveDesktopSessionCookie(()=>session.cookies.get({url:runtime.origin,name:"helix_session"}))!==account.sessionId)
                    throw Error("subscriber_world_or_account_changed");
                }},native);
              if (outcome.state==="held") return "Hosted summary skipped before dispatch.";
              if (outcome.state==="withheld") return "Summary withheld. Follow-up allowance used $"+(outcome.micros/1e6).toFixed(6)+".";
              if (outcome.state==="read" && outcome.report.output.kind==="final") return outcome.report.output.text;
              return "Hosted summary unconfirmed. Check membership usage.";
            });
            subscriberTranscript.finishStorageReview(...args,summary);
            unfinishedReview = undefined;
            return {ok:true,storage};
          }
          if (discovery || input.operation === "subscriber_storage_sort") {
            let discovered: ReturnType<typeof validateDiscoveryChoice> | undefined;
            let exploration: Exploration|undefined;
            let passageBody: {feet:{x:number;y:number;z:number};release:()=>Promise<void>}|null|undefined;
            const checkWithdrawal = () => {
              if (chatProposal && discovered) subscriberTranscript.assertFreshWithdrawal(
                account.profileId,chatProposal.conversation,chatProposal.turnId,{
                  worldId:spikeIntegratedWorldId(world),dimension:discovered.dimension,item:discovered.item,
                  source:discovered.source.anchor,destination:discovered.destination.anchor});
            };
            let assertSurvey:(()=>Promise<void>)|undefined;
            let readback:StorageReadback|undefined;
            let planningCost = 0;
            let playerGoal = "";
            const observe = (delta:Parameters<typeof subscriberTranscript.observeSpike>[5],surveyId?:string) => {
              if (!chatProposal) return;
              try {
                subscriberTranscript.observeSpike(account.profileId,chatProposal.conversation,chatProposal.turnId,
                  account.sessionId,spikeIntegratedWorldId(world),delta,requestId.slice("capped:spike-".length),surveyId);
              } catch { /* Never turn a missing display observation into a game failure. */ }
            };
            const recordEvidence = (facts: SubscriberStorageEvidence) => {
              if (!chatProposal) return;
              try {
                subscriberTranscript.recordStorageEvidence(account.profileId, chatProposal.conversation, chatProposal.turnId, facts,spikeIntegratedWorldId(world));
              } catch {
                // Display evidence is best effort. It must never interrupt an approved game action.
                console.warn("Subscriber Window Preview evidence unavailable");
              }
            };
            const showBalance=(remaining:number,spentAtRead=0)=>observe({balance:{remaining,spentAtRead,at:Date.now()}});
            if (discovery) {
              await shared.assertAccount();
              savedPlan?.assertCurrent("pending");
              const showInspection = (survey?:ReturnType<typeof displaySurvey>) => {
                if (!chatProposal || !chatGoal) return;
                try {
                  subscriberTranscript.showStorageInspection(account.profileId,chatProposal.conversation,
                    chatProposal.turnId,account.sessionId,spikeIntegratedWorldId(world),survey);
                } catch { /* Inspection display cannot affect review or approval. */ }
              };
              showInspection();
              const review = chatProposal && chatGoal
                ? await requestChatStorageReview(world, savedPlan ? privateDiscoverySurvey : chatGoal, surveyOnly)
                : undefined;
              if (review?.kind === "survey") {
                await shared.assertAccount();
                savedPlan?.assertCurrent("pending");
                if (!chatProposal || quitting || event.sender.isDestroyed() || !isTrustedRendererUrl(event.sender.getURL(),runtime.origin))
                  throw Error("subscriber_world_or_account_changed");
                subscriberTranscript.finishStorageSurvey(account.profileId,chatProposal.conversation,chatProposal.turnId,review);
                return {ok:true};
              }
              if (surveyOnly) throw Error("subscriber_proposal_unavailable");
              const observed = review?.observation ?? await readStorageDiscovery(world);
              showInspection(displaySurvey(observed));
              playerGoal = observed.goal;
              const shadow=chatProposal && !subscriberRehearsal ? {
                current:()=>!quitting && mainWindow===owner && !owner.isDestroyed() && !event.sender.isDestroyed() &&
                  isTrustedRendererUrl(event.sender.getURL(),runtime.origin) &&
                  subscriberTranscript.spikePlanningCurrent(account.profileId,chatProposal.conversation,
                  chatProposal.turnId,account.sessionId,spikeIntegratedWorldId(world),observed.observedAt),
                publish:(value:NonNullable<Parameters<typeof observe>[0]["shadow"]>)=>observe({shadow:value}),
              } : undefined;
              let summaryRequested=false;
              let allowLocalRecheck=false;
              let permissionMode:"full"|"custom"|undefined;
              const reasoningLabel=planningReasoningLabel;
              const approveConnected=async(title:string,button:string,message:string,detail:string)=>{
                if (!shadow?.current()) return false;
                const decision=await dialog.showMessageBox(owner,{
                  title,message,detail,buttons:["Cancel",button],defaultId:0,cancelId:0,
                  checkboxLabel:reasoningLabel,checkboxChecked:false,
                });
                if (decision.response!==1 || !shadow.current()) return false;
                return decision.checkboxChecked ? "reasoning" as const : true;
              };
              const reply = await requestStorageChoice(world,observed,{
                source:chatProposal ? "chat" : "manual",plan:savedPlan,assertAccount:shared.assertAccount,
                pursuit:chatProposal && shadow && !savedPlan ? {
                  funding:()=>shared.device.cappedStatus(account.profileId),
                  publish:(pursuit,remaining)=>observe({pursuit,...(remaining!==undefined &&
                    {balance:{remaining,spentAtRead:0,at:Date.now()}})}),
                } : undefined,
                recovery:chatProposal && shadow && !savedPlan && observed.requestId ? (fullCompanion,pursuit)=>startRecovery(
                  app.getPath("userData"),safeStorage,{
                    profile:account.profileId,conversation:chatProposal.conversation,turn:chatProposal.turnId,
                    world:observed.worldId,session:account.sessionId,survey:observed.requestId!,
                    file:path.join(world,"spike-storage-discovery.json"),expires:observed.observedAt+300_000,
                    fullCompanion,pursuit,reasoning:summaryRequested,link:()=>shared.device.spikeReviewLink(account.profileId),
                  }) : undefined,
                shadow,
                connected:shadow && !savedPlan ? {
                  control:passageKey() ? {
                    profile:account.profileId,requestId,
                    confirmScout:async(message,detail,active,hasViews)=>{
                      await shared.assertAccount();
                      if (!shadow.current() || !active()) return false;
                      observe({pendingReview:"walk"});
                      const abort=new AbortController();
                      const timer=setInterval(()=>{
                        try {if (shadow.current() && active()) return;} catch { /* Expired review. */ }
                        abort.abort();
                      },250);
                      try {
                        const decision=await dialog.showMessageBox(owner,{title:"Review Spike’s observation walk",message,
                          detail:"World · "+path.basename(world)+"\n\n"+detail,
                          buttons:["Cancel","Allow walk only",...(hasViews ? ["Allow walk + one listed step"] : [])],
                          signal:abort.signal,defaultId:0,cancelId:0});
                        if (abort.signal.aborted || !shadow.current() || !active()) return false;
                        if (hasViews && decision.response===2) return "views" as const;
                        return decision.response===1 ? "walk" as const : false;
                      } finally {
                        clearInterval(timer);
                        observe({pendingReview:undefined});
                      }
                    },
                    confirm:async(message,detail,active)=>{
                      await shared.assertAccount();
                      if (!shadow.current() || !active()) return false;
                      observe({pendingReview:"switch"});
                      const abort=new AbortController();
                      const timer=setInterval(()=>{
                        try {if (shadow.current() && active()) return;} catch { /* Close a stale prompt. */ }
                        abort.abort();
                      },250);
                      try {
                        const decision=await dialog.showMessageBox(owner,{title:"Review Spike’s switch proposal",message,
                          detail:"World · "+path.basename(world)+"\n\n"+detail,buttons:["Cancel","Allow one use"],
                          signal:abort.signal,defaultId:0,cancelId:0});
                        return decision.response===1 && !abort.signal.aborted && shadow.current() && active();
                      } finally {
                        clearInterval(timer);
                        observe({pendingReview:undefined});
                      }
                    },
                  } : undefined,
                  publish:connectedSearch=>observe({connectedSearch}),
                  confirmPassage:(message,detail)=>approveConnected("Review a possible passage check",
                    "Share observations and allow one check",message,detail),
                  confirmAfterCheck:(message,detail)=>approveConnected("Review the result of Spike’s check",
                    "Share measurement and plan once",message,detail),
                  confirm:(message,detail)=>approveConnected("Plan from newly observed supplies",
                    "Share counts and plan once",message,detail),
                } : undefined,
                confirm:async (message,detail)=>{
                  let low=true;
                  if(shadow && !savedPlan && observed.requestId){
                    const proposal=previewExploration(observed);
                    const consent=await companionReview({
                      objective:message,world:path.basename(world),expires:observed.observedAt+300_000,pursuit:true,
                      explorationDetail:proposal?.detail,
                      ready:()=>!!passageKey() && recoveryVaultReady(app.getPath("userData"),safeStorage),
                      show:options=>dialog.showMessageBox(owner,options),
                    });
                    if(!consent.choice) return false;
                    permissionMode=consent.choice;
                    low=consent.reasoning;
                    if(consent.choice==="full"){
                      summaryRequested=low;
                      if(proposal){
                        exploration=proposal.admit({profile:account.profileId,requestId,current:shadow.current});
                        return exploration;
                      }
                      return "pursuit" as const;
                    }
                  }
                  const {response,checkboxChecked}=await dialog.showMessageBox(owner,{
                    title:"Plan from discovered chests",message,
                    ...(shadow && {checkboxLabel:reasoningLabel,checkboxChecked:low}),
                    detail:detail+(shadow ? "\n\nOptional shadow review uses one additional OpenAI Responses call from your included allowance. It shares the same instructions and counts plus the planning outcome. Its recommendation appears only in your activity view. It cannot answer for you or authorize a move." : "")+
                      (shadow && !savedPlan ? "\n\nLocal recheck repeats the nearby survey once on a shortage. Connected search lets Spike request one read of up to eight ordinary chests along connected floors within 12 blocks on each horizontal axis and six vertically. New counts and nearby controls stay local unless you separately approve a second decision. Neither option moves Spike, moves items or operates controls." : ""),
                    buttons:["Cancel","Plan using my membership",...(shadow ? ["Plan + shadow review"] : []),
                      ...(shadow && !savedPlan ? ["Plan + local recheck","Plan + connected search"] : [])],
                    defaultId:0,cancelId:0,
                  });
                  summaryRequested=!!shadow && checkboxChecked;
                  allowLocalRecheck=response===3 && !!shadow && !savedPlan;
                  if (response===4 && shadow && !savedPlan) {
                    if(!passageKey() || !recoveryVaultReady(app.getPath("userData"),safeStorage)) {
                      const single=await dialog.showMessageBox(owner,{title:"Connected search",message:"Reconsideration needs local game pairing and an initialized encrypted profile.",
                        buttons:["Cancel","Plan without reconsideration"],defaultId:0,cancelId:0});
                      return single.response===1?"connected" as const:false;
                    }
                    const choice=await dialog.showMessageBox(owner,{
                      title:"Connected search · optional reconsideration",
                      message:"May Spike reconsider one rejected proposal before any action?",
                      detail:"One extra OpenAI call may share the same goal, counts and options plus the operation and failed format rule or the rejected labels, quantity and failed condition. Format feedback may identify a required field or flag extra fields. A fresh choice can follow extra descriptions or fields from other actions containing only text or null. Extra names and values stay private. Uses your included allowance only. Maximum four planning calls total, including this replacement. Later decisions and actions still require review. Expires at "+
                        new Date(observed.observedAt+300_000).toLocaleTimeString()+". Requires a fresh game confirmation. F10 stops continuation.",
                      buttons:["Cancel","Original plan only","Allow one reconsideration"],defaultId:1,cancelId:0,
                    });
                    return choice.response===2?"recover" as const:choice.response===1?"connected" as const:false;
                  }
                  return response===2 && shadow ? "shadow" as const : response===1 || allowLocalRecheck;
                },
                claim:()=>{
                  if (!chatProposal) return;
                  subscriberTranscript.claimStorageProposal(account.profileId,chatProposal.conversation,chatProposal.turnId);
                  observe({review:"planning",permissionMode,survey:displaySurvey(observed),
                     ...(exploration && {exploration:{count:exploration.count,item:exploration.item}}),
                    ...(permissionMode==="full" && {pursuit:{limitMicros:50000 as const,spentMicros:0,
                      reservedMicros:0,decisions:0,state:"ready" as const}})},surveyFingerprint(observed));
                  unfinishedReview=()=>subscriberTranscript.finishStorageReview(account.profileId,chatProposal.conversation,chatProposal.turnId,
                    "Review ended without a verified transfer receipt. Check the world and allowance before starting another job.");
                },
                ask:async (prompt,followup)=>{
                  // The second review has its own opt-in. Keep its optional
                  // summary separate until settlement and survey revalidation.
                  const initialSummary=summaryRequested && !followup;
                  summaryRequested=false;
                  const answer=await askStoragePlanner(shared.device,account.profileId,prompt,shadow ? {
                    reasoning:followup?.reasoning ?? initialSummary,
                    attempt:followup?.attempt,
                    onSummary:initialSummary ? summary=>{ if (shadow.current()) observe({summary}); } : undefined,
                  } : undefined);
                  if (answer.includedProviderRemainingMicrosUsd!==undefined) showBalance(answer.includedProviderRemainingMicrosUsd);
                  return answer;
                },
                recordCost:micros=>{
                  planningCost=micros;
                  recordEvidence({planning_micros:micros});
                },
              });
              if (!reply.ok) {
                if (reply.code==="subscriber_discovery_stale") observe({review:"stale"});
                if ("connectedEnd" in reply && reply.connectedEnd && chatProposal) {
                  const insufficient=reply.code==="subscriber_discovery_shortfall";
                  const checked=reply.code==="subscriber_discovery_passage_checked";
                  const held=reply.code==="subscriber_discovery_control_held";
                  const scouted=reply.code==="subscriber_discovery_scouted";
                  const walkHeld=reply.code==="subscriber_discovery_walk_held";
                  const walkStopped=reply.code==="subscriber_discovery_walk_stop";
                  const stopped=reply.code==="subscriber_discovery_passage_stop";
                  const expired=reply.code==="subscriber_discovery_wait_expired";
                  const question=reply.code==="subscriber_discovery_passage_question";
                  const declined=reply.code==="cancelled";
                  const clarify=question || reply.code==="subscriber_discovery_clarify";
                  observe({review:insufficient || checked || held || stopped || expired || scouted || walkStopped || walkHeld ? "shortfall" : declined ? "declined" : clarify ? "clarify" :
                    reply.code==="subscriber_discovery_stale" ? "stale" : "invalid"});
                  subscriberTranscript.finishStorageReview(account.profileId,chatProposal.conversation,chatProposal.turnId,
                    reply.code==="subscriber_discovery_budget_exhausted" ? (permissionMode==="full" ?
                      "There was no room for the next planning reservation. No transfer was approved." :
                      "All four planning calls were used. No transfer was approved.") :
                    reply.code==="subscriber_discovery_no_chests" ? "The connected survey returned no eligible chests. The count and destination remain unverified." :
                    scouted ? "Spike completed an observation walk. See the measured sight lines and decision timing in activity. No switch use or transfer was approved." :
                    walkHeld ? "Spike proposed an observation walk. The walk or its next decision could not be verified. No switch use or transfer was approved." :
                    walkStopped ? "Spike chose to stop the observation walk. No switch use or transfer was approved." :
                    held ? "Spike proposed using a control. The interaction area was occupied or blocked. No transfer was approved." :
                    question ? "Spike has a question after checking the control. See Spike’s activity in this session. No transfer was approved." :
                    checked ? "Spike checked the standing space. No transfer was approved." :
                    stopped ? "Spike chose to stop after the connected search. No transfer was approved." :
                    expired ? "Spike waited for the area to clear. No clearance was verified in time. No transfer was approved." :
                    insufficient ? "Spike searched connected storage. No single eligible stack met the requested quantity. No transfer was approved." :
                    declined ? "The additional review was declined. No transfer was approved." :
                    clarify ? "Spike requested clarification after searching connected storage. No transfer was approved." :
                    "The connected storage result could not be verified. No transfer was approved.");
                  unfinishedReview=undefined;
                }
                return reply;
              }
              assertSurvey=reply.assertSurvey;
              passageBody="passageBody" in reply ? reply.passageBody : undefined;
              const decisionSurvey="connectedSurvey" in reply && reply.connectedSurvey ? reply.connectedSurvey : observed;
              try { discovered = validateDiscoveryChoice(decisionSurvey, reply.text,savedPlan?.context); }
              catch (error) {
                if (error instanceof StorageShortfall && chatProposal && shadow) {
                  await shared.assertAccount();
                  await reply.assertSurvey();
                  savedPlan?.assertCurrent("planning");
                  if (!shadow.current()) throw Error("subscriber_discovery_stale");
                  observe({review:"shortfall",shortage:error.shortage});
                  subscriberTranscript.finishStorageReview(account.profileId,chatProposal.conversation,chatProposal.turnId,
                    discoveryEndings.shortfall);
                  unfinishedReview=undefined;
                  if (allowLocalRecheck) {
                    releaseChatReview?.();
                    releaseChatReview=undefined;
                    await subscriberTranscript.surveyAgain(account.profileId,chatProposal.conversation,chatProposal.turnId,
                      account.sessionId,spikeIntegratedWorldId(world),observed.observedAt,async()=>{
                        await shared.assertAccount();
                        return mainWindow===owner && !owner.isDestroyed();
                      },(id,active)=>surveyStorageAgain(world,id,observed.observedAt,active));
                  }
                  return {ok:false,code:error.message,planningCost};
                }
                const code = error instanceof Error && ["subscriber_discovery_clarify","subscriber_discovery_no_gain",
                  "subscriber_discovery_response_invalid", "subscriber_discovery_choice_invalid"].includes(error.message)
                  ? error.message : "subscriber_discovery_target_invalid";
                const clarify=code==="subscriber_discovery_clarify";
                const noGain=code==="subscriber_discovery_no_gain";
                // A split inventory can make the sorter decline NO_GAIN as a
                // consolidation verdict. It still isn't an owner question.
                const endedReview=permissionMode==="full" && (noGain || clarify && reply.text==="NO_GAIN");
                observe({review:noGain ? "no_gain" : clarify ? "clarify" : "invalid",
                  ...(clarify && "clarification" in reply && reply.clarification && shadow?.current()
                    ? {clarification:reply.clarification} : {})});
                if (chatProposal) {
                  subscriberTranscript.finishStorageReview(account.profileId,chatProposal.conversation,chatProposal.turnId,
                    endedReview ? discoveryEndings.pursuitStop : noGain ? discoveryEndings.noGain
                    : clarify ? discoveryEndings.clarify
                      : "Spike could not verify the proposed move against the survey. No transfer was approved.");
                  unfinishedReview=undefined;
                }
                return { ok: false, code, planningCost };
              }
              if (chatProposal) {
                const { source, destination, item } = discovered;
                const countAt = (anchor: typeof source.anchor) => decisionSurvey.chests.find(chest =>
                  chest.anchor.x === anchor.x && chest.anchor.y === anchor.y && chest.anchor.z === anchor.z)!.items[item] ?? 0;
                recordEvidence({ proposal: { source: source.anchor, destination: destination.anchor, item, dimension:discovered.dimension,
                  ...(discovered.exact && {count:discovered.exact.count,exact_batch_v1:true}),
                  source_count: countAt(source.anchor), destination_count: countAt(destination.anchor) } });
              }
            }
            checkWithdrawal();
            const result = await subscriberSpikeStorage.run({ ...shared, worldId: spikeIntegratedWorldId(world),
              discovered, passageFeet:passageBody?.feet, fromAgentChat: Boolean(chatProposal),
              onTerrain:terrain=>observe({terrain}),
              onProgress:execution=>observe({execution}),
              onBalance:showBalance,
              onInventory:inventory=>observe({inventory}),
              ...(chatProposal ? { onDecisionReceipt: (count: number, measuredMicros: number) =>
                recordEvidence({ decisions: { count, measured_micros: measuredMicros } }) } : {}),
              ...(markedItem ? { marked: { world, item: markedItem } } : {}),
              approve: async (detail,funding) => {
                await shared.assertAccount();
                await assertSurvey?.();
                savedPlan?.assertCurrent("planning");
                checkWithdrawal();
                const jobId=requestId.slice("capped:spike-".length);
                if(exploration){
                  if(!discovered || !chatProposal || !assertSurvey || savedPlan || subscriberRehearsal)
                    throw Error("subscriber_move_approval_changed");
                  await shared.assertAccount();
                  await assertSurvey();
                  checkWithdrawal();
                  exploration.deliver(discovered,spikeIntegratedWorldId(world),requestId,account.profileId);
                  shared.selectWorld();
                  recordEvidence({approved_job_id:jobId});
                  return true;
                }
                const offer=chatProposal && discovered ? storageReadbackOffer({
                  transcript:subscriberTranscript,device:shared.device,profile:account.profileId,
                  ...chatProposal,world,jobId,funding,revision:savedPlan?.context.revision,
                  assertAccount:async()=>{
                    await shared.assertAccount();
                    if (quitting || !isTrustedRendererUrl(event.sender.getURL(),runtime.origin) ||
                        await readActiveDesktopSessionCookie(()=>session.cookies.get({url:runtime.origin,name:"helix_session"}))!==account.sessionId)
                      throw Error("subscriber_world_or_account_changed");
                  },
                }) : undefined;
                observe({awaitingApproval:true,pendingReview:"transfer"});
                const confirmed = await dialog.showMessageBox(owner, { title: "Approve Spike’s storage job",
                  message: `Use your membership to sort ${discovered?.item ?? markedItem ?? "mud"} in ${path.basename(world)}?`,
                  detail: discovered ? (planDetail ? "" : `Goal: ${playerGoal}\n`) +
                    `Planning used $${(planningCost / 1e6).toFixed(6)}.\n${detail}` +
                    (chatProposal ? "\nWindow Preview shows local Fabric terrain and Spike’s measured positions during this move. On receipt questions in this chat, the Agent may use measured sample counts, timing and distance." : "") +
                    (offer ? "\n\n"+offer.detail : "") + (planDetail ? "\n\n"+planDetail : "") : detail,
                  buttons: offer?.buttons ?? ["Cancel", "Approve this job"], defaultId: 0, cancelId: 0 })
                  .finally(()=>observe({awaitingApproval:false,pendingReview:undefined}));
                if (confirmed.response !== 1 && !(offer && confirmed.response===2)) {
                  observe({review:"declined"});
                  return false;
                }
                await shared.assertAccount();
                await assertSurvey?.();
                savedPlan?.assertCurrent("planning");
                checkWithdrawal();
                readback=offer?.choose(confirmed.response);
                if (confirmed.response===2 && !readback) return false;
                shared.selectWorld();
                recordEvidence({ approved_job_id: jobId });
                return true;
              } }).catch(error => {
                const reason = error instanceof Error && /^(?:subscriber_|resident_|room_forbidden$|account_policy_blocked$|setup_contract_)[a-z_]*$/.test(error.message)
                  ? error.message : "subscriber_storage_unconfirmed";
                try {
                  writeFileSync(path.join(worldOwner.userDataPath, "logs", "desktop-subscriber-storage-status.log"),
                    new Date().toISOString() + " " + reason + "\n", { flag: "a", mode: 0o600 });
                } catch { /* Diagnostic storage does not change the job outcome. */ }
                throw error;
              }).finally(()=>passageBody?.release());
            if (chatProposal && discovered) {
              const position = ({ x, y, z }: typeof discovered.source.anchor) => `(${x}, ${y}, ${z})`;
              const dollars = (micros: number) => "$" + (micros / 1e6).toFixed(6);
              const summary = [
                `Spike chose ${position(discovered.source.anchor)} as the source and ${position(discovered.destination.anchor)} as the destination in ${discovered.dimension}.`,
                `Minecraft reported ${result.moved} ${discovered.item} moved in ${result.batches} ${result.batches === 1 ? "batch" : "batches"}.`,
                ...(result.approachSummary ? [result.approachSummary + "."] : []),
                `Chest planning used ${dollars(planningCost)}. Allowance before sorting ${dollars(result.before)}, after sorting ${dollars(result.after)}. Sorting used ${dollars(result.cost)}.`,
                `Job ${result.jobId}.`,
              ].join(" ");
              let cloudSummary = "";
              const nativeResult = {
                job_id: result.jobId, item: discovered.item, moved: result.moved, batches: result.batches,
                sorting_allowance_before_micros: result.before, sorting_allowance_after_micros: result.after,
              };
              recordEvidence({ native_result: nativeResult });
              if (readback) {
                const outcome=await readback(result.sessionId,nativeResult);
                if (outcome.state==="read" && outcome.report.output.kind==="final") {
                  const report=outcome.report;
                  cloudSummary = " Cloud Codex read the native receipt. Follow-up allowance used " +
                    dollars(outcome.micros) + ". " + outcome.report.output.text;
                  if (runtime.spikeBountyRecorder) {
                    try {
                      const recorded = await runtime.spikeBountyRecorder.record({
                        profileId: account.profileId, worldId: spikeIntegratedWorldId(world), dimension: discovered.dimension,
                        source: discovered.source, destination: discovered.destination, chatRequest: chatProposal.turnId, report,
                        nativeFacts: { job_id: result.jobId, item: discovered.item, moved: result.moved, batches: result.batches },
                      });
                      if (recorded) cloudSummary += " The native receipt is ready to post as a Spike transfer bounty during this app session.";
                    } catch { cloudSummary += " Saving the local bounty receipt failed."; }
                  }
                } else if (outcome.state==="withheld") {
                  cloudSummary=" Summary withheld after review. Follow-up allowance used "+dollars(outcome.micros)+".";
                } else cloudSummary=outcome.state==="held" ? " Summary skipped before dispatch." :
                  " Cloud receipt readback unconfirmed. Check membership usage.";
              }
              subscriberTranscript.finishStorageReview(account.profileId, chatProposal.conversation, chatProposal.turnId, summary + cloudSummary);
            }
            unfinishedReview = undefined;
            return { ok: true, storage: result, planningCost };
          }
          const requestedApp = "applicationId" in input ? z.string().uuid().safeParse(input.applicationId) : undefined;
          if (requestedApp && (!requestedApp.success || !privatePlanning || subscriberRehearsal ||
              input.operation!=="five_cobblestone_transfer")) return {ok:false,code:"invalid_request"};
          const partnerId = privatePlanning && !subscriberRehearsal && input.operation === "five_cobblestone_transfer"
            ? requestedApp?.data ?? process.env.CASIMIR_PRIVATE_SPIKE_REVIEW_APP?.trim() : undefined;
          const externalReview = partnerId ? externalSpikeReview({
            applicationId: partnerId, recheck: shared.assertAccount,
            exchange: body => shared.device.exchangeExternalReview(account.profileId,body),
            advise: body => shared.device.requestReviewAdvice(account.profileId,body),
            approveAdvice: async detail => (await dialog.showMessageBox(owner,{title:"Spike inventory advice",
              message:"Use included allowance for one inventory check?",detail,buttons:["Cancel","Approve advice only"],
              defaultId:0,cancelId:0})).response===1,
            consent: async detail => (await dialog.showMessageBox(owner,{title:"Private Spike integration",
              message:"Share one observation and wait for the dashboard?",detail,buttons:["Cancel","Share counts"],
              defaultId:0,cancelId:0})).response===1,
          }) : undefined;
          const result = await subscriberSpikeTransfer.run({ ...shared, externalReview,
            approve: async detail => (await dialog.showMessageBox(owner, { title: "Approve Spike’s five-cobblestone job",
              message: "Use your subscription allowance for this transfer?", detail, buttons: ["Cancel", "Approve transfer"],
              defaultId: 0, cancelId: 0 })).response === 1 });
          return { ok: true, transfer: result };
        }
        if (requestId === "read_latest") {
          const result = await runtime.managedAiDeviceLinkClient.latestSpikeReceipt(account.profileId);
          const receipt = result.receipt as Record<string, unknown> | null;
          if (receipt && typeof receipt.proposal === "string" && typeof receipt.requestId === "string") {
            try {
              const raw = receipt.proposal;
              const contextId = typeof receipt.revisionOf === "string" ? receipt.requestId + ":" + receipt.revisionOf : receipt.requestId;
              receipt.proposal = await describeSpikeProposal(app.getPath("userData"), account.profileId,
                contextId, raw);
              const jobId = receipt.requestId;
              const checkOrRevise = async (before: Awaited<ReturnType<typeof loadSpikeContext>>,
                source: typeof before.source, destination: typeof before.destination) => {
                if (!isCurrentDesktopMinecraftWorld(app.getPath("userData"), account.profileId, before.source.worldPath))
                  return { ok: false, code: "world_selection_changed" };
                try { recheckSpikeInventories(before, source, destination); }
                catch (error) {
                  if (!(error instanceof Error) || error.message !== "chest_changed" || receipt.revisionOf ||
                      typeof receipt.proposalTurn !== "string") throw error;
                  if (receipt.state === "settled") return { ok: false, code: "settled_plan_changed" };
                  const confirm = await dialog.showMessageBox(owner, { type: "question", buttons: ["Cancel", "Ask Spike to revise"],
                    defaultId: 0, cancelId: 0, title: "The chests changed",
                    message: "Send the updated inventories to Spike for a new decision within this job’s original spending ceiling?" });
                  if (confirm.response !== 1) return { ok: false, code: "cancelled" };
                  const checked = await current();
                  if (!checked || !sameActiveDesktopAccountSession(account, checked))
                    return { ok: false, code: "sign_in_required" };
                  await saveSpikeContext(app.getPath("userData"), account.profileId, jobId + ":" + receipt.proposalTurn,
                    { ...source, target: before.source.target }, { ...destination, target: before.destination.target });
                  await runtime.managedAiDeviceLinkClient.reviseSpikePlan(account.profileId, jobId,
                    receipt.proposalTurn, spikeIntegratedWorldId(source.worldPath), source.slots, destination.slots);
                  return { ok: true, code: "replanning" };
                }
                return null;
              };
              const prepareRoom = input && typeof input === "object" && "prepareRoom" in input &&
                input.prepareRoom === receipt.requestId;
              if ((prepareRoom || input && typeof input === "object" && "inspectResidentScope" in input &&
                  input.inspectResidentScope === true) && JSON.parse(raw).moves.length === 1) {
                const before = await loadSpikeContext(app.getPath("userData"), account.profileId, contextId);
                if (!before.source.ownerPlayerRef || before.source.ownerPlayerRef !== before.destination.ownerPlayerRef)
                  return { ok: false, code: "world_player_unconfirmed" };
                if (receipt.boundWorld !== spikeIntegratedWorldId(before.source.worldPath)) throw Error("world_binding_changed");
                if (!isCurrentDesktopMinecraftWorld(app.getPath("userData"), account.profileId, before.source.worldPath))
                  return { ok: false, code: "world_selection_changed" };
                if (prepareRoom) {
                  const fresh = await refreshMarkedSpikeChests(before.source.worldPath);
                  const revised = await checkOrRevise(before, fresh.source, fresh.destination);
                  if (revised) return revised;
                  const confirm = await dialog.showMessageBox(owner, { type: "question", buttons: ["Cancel", "Prepare Spike’s room"],
                    cancelId: 0, defaultId: 0, title: "Connect Minecraft to Spike’s local room",
                    message: `Let the Fabric sensor share observations from ${path.basename(before.source.worldPath)} with this job’s local room?`,
                    detail: `CasimirBot will pair the sensor for up to 30 minutes, create or reopen a hosted room, and ask Minecraft to place or reconnect Spike in this world. Moving items requires separate approval.\n\n${receipt.proposal}` });
                  if (confirm.response !== 1) return { ok: false, code: "cancelled" };
                }
                const connectUntil = await runtime.managedAiDeviceLinkClient.inspectSpikeStartup(account.profileId, receipt.requestId,
                  spikeIntegratedWorldId(before.source.worldPath));
                if (prepareRoom) {
                  const active = await current();
                  if (!active || !sameActiveDesktopAccountSession(account, active)) return { ok: false, code: "sign_in_required" };
                  const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
                    method: "POST", redirect: "error", signal: AbortSignal.timeout(40000),
                    headers: { Origin: runtime.origin, [DESKTOP_SESSION_HEADER]: runtime.secret,
                      Cookie: `helix_session=${account.sessionId}`, "Content-Type": "application/json",
                      "x-casimir-spike-startup": runtime.spikeStartupSecret },
                    body: JSON.stringify({ profile: account.profileId, requestId: receipt.requestId, worldId: receipt.boundWorld, connectUntil,
                      prepareHosted: true, resident: { ownerPlayerRef: before.source.ownerPlayerRef, proposalTurn: receipt.proposalTurn,
                        ...(typeof receipt.revisionOf === "string" ? { revisionOf: receipt.revisionOf } : {}),
                        chestPlan: residentPlanForObservations(before.source, before.destination) } }) });
                  if (!response.ok) {
                    const failure = await response.json().catch(() => null);
                    const known = ["account_policy_blocked", "subscriber_world_or_account_changed", "subscriber_source_unavailable",
                      "subscriber_hosted_authorization_required", "subscriber_hosted_operation_unconfirmed"];
                    return { ok: false, code: known.includes(failure?.error) ? failure.error : "local_room_unavailable" };
                  }
                  const room = await response.json();
                  if (room.requestId !== receipt.requestId || room.worldId !== receipt.boundWorld || typeof room.localRoomId !== "string")
                    return { ok: false, code: "local_room_unavailable" };
                  receipt.localRoomId = room.localRoomId;
                  receipt.sensor = room.sensor;
                  receipt.hostedRoomId = room.hostedRoomId;
                  receipt.resident = room.resident;
                }
                receipt.expectedResident = { profileId: account.profileId, worldId: receipt.boundWorld, ownerPlayerRef: before.source.ownerPlayerRef,
                  plan: residentPlanForObservations(before.source, before.destination) };
              }
              const preflight = input && typeof input === "object" && "recheck" in input && input.recheck === receipt.requestId;
              if (preflight || (input && typeof input === "object" && "audit" in input && input.audit === receipt.requestId)) {
                const move = JSON.parse(raw).moves[0];
                if (!move) return { ok: false, code: "no_move" };
                const before = await loadSpikeContext(app.getPath("userData"), account.profileId, contextId);
                const { source, destination } = await refreshMarkedSpikeChests(before.source.worldPath);
                if (preflight) {
                  if (receipt.boundWorld !== spikeIntegratedWorldId(before.source.worldPath)) throw Error("world_binding_changed");
                  const revised = await checkOrRevise(before, source, destination);
                  if (revised) return revised;
                  receipt.inventoriesMatch = true;
                  if (input && typeof input === "object" && "approveSession" in input &&
                      typeof input.approveSession === "string" && /^[a-f0-9-]{36}$/u.test(input.approveSession)) {
                    if (typeof receipt.proposalTurn !== "string" || !("expectedTurn" in input) ||
                        input.expectedTurn !== receipt.proposalTurn) return { ok: false, code: "plan_changed" };
                    const confirm = await dialog.showMessageBox(owner, { type: "question",
                      title: "Approve one Spike transfer", message: String(receipt.proposal),
                      detail: `Job ${receipt.requestId}. Approve moving these items once in the reviewed companion session?`,
                      buttons: ["Cancel", "Approve one move"], defaultId: 0, cancelId: 0 });
                    if (confirm.response !== 1) return { ok: false, code: "cancelled" };
                    const stillSignedIn = await current();
                    if (!stillSignedIn || !sameActiveDesktopAccountSession(account, stillSignedIn))
                      return { ok: false, code: "sign_in_required" };
                    const refreshed = await refreshMarkedSpikeChests(before.source.worldPath);
                    const approvedPlan = recheckSpikeInventories(before, refreshed.source, refreshed.destination);
                    await runtime.managedAiDeviceLinkClient.inspectSpikeStartup(account.profileId, receipt.requestId,
                      spikeIntegratedWorldId(before.source.worldPath));
                    if (!isCurrentDesktopMinecraftWorld(app.getPath("userData"), account.profileId, before.source.worldPath))
                      return { ok: false, code: "world_selection_changed" };
                    receipt.moveApproval = await reserveSpikeMove(app.getPath("userData"), account.profileId,
                      receipt.requestId, input.approveSession, "startSubscriberMove" in input && input.startSubscriberMove === true ? receipt.proposalTurn : undefined);
                    if ("startSubscriberMove" in input && input.startSubscriberMove === true) {
                      const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
                        method: "POST", redirect: "error", signal: AbortSignal.timeout(40000),
                        headers: { Origin: runtime.origin, [DESKTOP_SESSION_HEADER]: runtime.secret,
                          Cookie: `helix_session=${account.sessionId}`, "Content-Type": "application/json",
                          "x-casimir-spike-startup": runtime.spikeStartupSecret },
                        body: JSON.stringify({ profile: account.profileId, requestId: receipt.requestId, worldId: receipt.boundWorld,
                          approvedMove: { sessionId: input.approveSession, proposalTurn: receipt.proposalTurn,
                            chestPlan: approvedPlan } }) });
                      if (!response.ok || (await response.json()).taskId !== "task:" + receipt.requestId)
                        return { ok: false, code: "subscriber_move_unconfirmed" };
                      receipt.moveStarted = true;
                    }
                  }
                } else {
                  const approval = await readSubscriberMoveApproval(app.getPath("userData"), account.profileId, receipt.requestId);
                  if (approval) {
                    if (approval.proposalTurn !== receipt.proposalTurn || source.ownerPlayerRef !== before.source.ownerPlayerRef ||
                        destination.ownerPlayerRef !== before.source.ownerPlayerRef || !before.source.ownerPlayerRef)
                      return { ok: false, code: "subscriber_move_approval_changed" };
                    const response = await fetch(runtime.origin + "/api/desktop/setup-contract/subscriber/spike-room", {
                      method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
                      headers: { Origin: runtime.origin, [DESKTOP_SESSION_HEADER]: runtime.secret,
                        Cookie: `helix_session=${account.sessionId}`, "Content-Type": "application/json",
                        "x-casimir-spike-startup": runtime.spikeStartupSecret },
                      body: JSON.stringify({ profile: account.profileId, requestId: receipt.requestId,
                        worldId: receipt.boundWorld, inspectMove: approval }) });
                    if (!response.ok) return { ok: false, code: "subscriber_move_unconfirmed" };
                    const journal = await response.json();
                    if (journal.requestId !== receipt.requestId || journal.proof?.count !== move.count ||
                        typeof journal.proof?.evidenceRef !== "string") return { ok: false, code: "subscriber_move_unconfirmed" };
                    receipt.transferEvidenceRef = journal.proof.evidenceRef;
                  }
                  receipt.audit = comparePrivateSpikeTransfer(before.source, before.destination, source, destination, move.count);
                }
              }
            } catch (error) {
              if (error instanceof Error && ["fresh_observations_required", "world_observation_unavailable", "world_player_changed", "chest_changed", "chest_identity_changed", "move_already_approved"].includes(error.message))
                return { ok: false, code: error.message };
              receipt.proposal = null;
              receipt.proposalInvalid = true;
            }
          }
          const after = await current();
          return after && sameActiveDesktopAccountSession(account, after)
            ? { ok: true, receipt: result.receipt } : { ok: false, code: "sign_in_required" };
        }
        if (!input || typeof input !== "object" || !("mode" in input) || !("ceilingCents" in input))
          return { ok: false, code: "invalid_request" };
        const worldOwner = { userDataPath: app.getPath("userData"), ownerProfileId: account.profileId };
        const previousWorld = inspectDesktopMinecraftIntegratedWorld(worldOwner);
        const world = await dialog.showOpenDialog(owner, { title: "Choose the open Minecraft world for Spike",
          defaultPath: path.join(previousWorld.gameDirectory ?? path.join(app.getPath("appData"), ".minecraft"), "saves"),
          properties: ["openDirectory"] });
        if (world.canceled) return { ok: false, code: "cancelled" };
        inspectSelectedMinecraftWorldDirectory(world.filePaths[0]);
        const { source, destination } = await refreshMarkedSpikeChests(world.filePaths[0]);
        if (!source.ownerPlayerRef || source.ownerPlayerRef !== destination.ownerPlayerRef)
          return { ok: false, code: "world_player_unconfirmed" };
        if (source.worldPath !== destination.worldPath || source.dimension !== destination.dimension ||
            source.anchor === destination.anchor) return { ok: false, code: "invalid_chest_snapshot" };
        const job = readSpikePlanningInput({ mode: input.mode, ceilingCents: input.ceilingCents,
          objective: "objective" in input ? input.objective : undefined,
          source: source.slots, destination: destination.slots });
        residentPlanForObservations(source, destination);
        const device = runtime.managedAiDeviceLinkClient;
        const status = await device.cappedStatus(account.profileId);
        const remaining = status.includedProviderRemainingMicrosUsd;
        if (status.state !== "active" || status.testMode !== false || remaining === undefined ||
            remaining < job.ceilingCents * 10_000) return { ok: false, code: "allowance_unavailable" };
        const list = (slots: readonly SpikeSlot[]) => {
          const occupied = slots.filter(s => s.item !== null);
          return [`${slots.length - occupied.length} of ${slots.length} slots empty`,
            ...occupied.map(s => `#${s.slot} ${s.item} ×${s.count}`)].join(", ");
        };
        const decision = await dialog.showMessageBox(owner, { type: "question", title: "Spike chest planning",
          message: "Send these two inventories to OpenAI to plan an iron transfer?",
          detail: [`Your request: ${job.objective}`, `Mode: ${job.mode}. Remaining allowance: $${(remaining / 1e6).toFixed(6)}. Maximum deduction: $${(job.ceilingCents / 100).toFixed(2)}.`,
            "OpenAI retains agent session state. Moving items requires a separate approval.",
            `Use ${source.worldPath} as this account’s selected Minecraft world (${source.dimension}).`,
            `Source ${source.anchor}: ${list(job.source)}`, `Destination ${destination.anchor}: ${list(job.destination)}`].join("\n\n"),
          buttons: ["Cancel", "Select world and approve planning"], defaultId: 0, cancelId: 0 });
        if (decision.response !== 1) return { ok: false, code: "cancelled" };
        if (Date.now() >= Math.min(source.expiresAt, destination.expiresAt)) {
          const fresh = await refreshMarkedSpikeChests(source.worldPath);
          try {
            recheckSpikeInventories({ source, destination }, fresh.source, fresh.destination);
          } catch {
            return { ok: false, code: "spike_review_changed" };
          }
        }
        const approvedAccount = await current();
        if (!approvedAccount || !sameActiveDesktopAccountSession(account, approvedAccount))
          return { ok: false, code: "sign_in_required" };
        const currentWorld = inspectDesktopMinecraftIntegratedWorld(worldOwner);
        if (currentWorld.gameDirectory !== previousWorld.gameDirectory || currentWorld.worldFolder !== previousWorld.worldFolder)
          return { ok: false, code: "world_selection_changed" };
        saveDesktopMinecraftIntegratedWorld({ ...worldOwner, worldDirectory: world.filePaths[0] });
        await saveSpikeContext(app.getPath("userData"), account.profileId, requestId, source, destination);
        const answer = await device.startPrivateSpikePlan(account.profileId, requestId, job, spikeIntegratedWorldId(source.worldPath));
        const after = await current();
        return after && sameActiveDesktopAccountSession(account, after) ? { ok: true, answer } :
          { ok: false, code: "outcome_unconfirmed", requestId };
      } catch (error) {
        if (error instanceof Error && (error.message === "minecraft_integrated_world_invalid" ||
            error.message === "minecraft_integrated_world_invalid: missing_world_sensor"))
          return storageReviewFailure("minecraft_integrated_world_invalid");
        if (error instanceof Error && ["cancelled", "external_receipt_unavailable", "external_receipt_pending", "external_review_changed", "external_observation_shared", "spike_job_pending", "chest_changed", "world_player_unconfirmed",
          "subscriber_world_or_account_changed", "subscriber_actor_not_connected", "subscriber_room_unavailable", "subscriber_repeat_changed",
          "subscriber_account_recheck_unavailable", "account_policy_blocked", "room_forbidden", "subscriber_source_unavailable",
          "subscriber_sensor_not_ready", "subscriber_resident_not_prepared",
          "subscriber_discovery_timeout", "subscriber_discovery_busy", "subscriber_discovery_needs_two_chests", "subscriber_discovery_review_changed",
          "subscriber_discovery_too_large", "subscriber_discovery_stale", "subscriber_plan_changed",
          "subscriber_discovery_budget_exhausted", "subscriber_discovery_planning_unconfirmed",
          "subscriber_contract_chests_ambiguous", "subscriber_contract_door_ambiguous", "subscriber_contract_inventory_unconfirmed",
          "subscriber_contract_stopped", "subscriber_contract_expired", "subscriber_proposal_expired", "subscriber_pickup_review_required",
          "subscriber_owner_unavailable", "subscriber_survival_required", "subscriber_proposal_unavailable", "subscriber_proposal_already_reviewed",
          "subscriber_hosted_authorization_required", "subscriber_hosted_operation_unconfirmed", "subscriber_native_review_required",
          "subscriber_readiness_unavailable", "subscriber_room_pilot_required", "subscriber_room_opt_in_required",
          "subscriber_room_closed", "subscriber_room_owner_changed", "subscriber_room_authority_changed",
          "setup_contract_request_invalid", "setup_contract_service_unavailable",
          ...subscriberActorStartupErrors,
          "subscriber_move_unconfirmed", "subscriber_audit_mismatch", "allowance_unavailable", "subscriber_mud_layout_missing",
          "subscriber_mud_layout_invalid", "subscriber_marked_item_missing", "subscriber_storage_choice_unconfirmed", "subscriber_storage_changed",
          "subscriber_storage_audit_mismatch", "subscriber_storage_held", "subscriber_storage_expired"].includes(error.message))
          return storageReviewFailure(error.message);
        if (error instanceof Error && error.message === "world_observation_unavailable") return { ok: false, code: error.message };
        if (error instanceof Error && error.message === "unsupported_chest_layout")
          return { ok: false, code: "unsupported_chest_layout" };
        if (error instanceof Error && ["invalid_chest_snapshot", "invalid_spike_request"].includes(error.message))
          return { ok: false, code: "invalid_chest_snapshot" };
        return error instanceof ManagedAiNativeTextError ? storageReviewFailure(error.code, requestId) :
          storageReviewFailure("service_unavailable");
      } finally {
        // A pending record also prevents a second dispatch if the local disk becomes unavailable.
        try { unfinishedReview?.(); } catch { /* Preserve the pending review. */ }
        releaseChatReview?.();
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_AGENT_BRIEF_CHANNEL,
    async (event, job: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (extra.length || !mainWindow || mainWindow.isDestroyed() ||
          mainWindow.webContents !== event.sender)
        return { ok: false, code: "invalid_request" };
      const session = event.sender.session;
      const account = await resolveActiveDesktopAccount(runtime, session,
        AbortSignal.timeout(5_000)).catch(() => null);
      if (account?.accountType !== "user")
        return { ok: false, code: "sign_in_required" };
      try {
        const answer = await runtime.managedAiDeviceLinkClient
          .runCappedAgentBrief(account.profileId, job);
        const current = await resolveActiveDesktopAccount(runtime, session,
          AbortSignal.timeout(5_000)).catch(() => null);
        if (!current || !sameActiveDesktopAccountSession(account, current))
          return { ok: false, code: "outcome_unconfirmed", requestId: answer.requestId };
        return { ok: true, answer };
      } catch (error) {
        return error instanceof ManagedAiNativeTextError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      }
    });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_VOICE_STOP_CHANNEL, async (event) => {
    assertTrustedRenderer(event.senderFrame?.url ?? "");
    if (!mainWindow || mainWindow.isDestroyed() ||
        mainWindow.webContents !== event.sender || !cappedVoiceStop)
      return { ok: false };
    const stop = cappedVoiceStop;
    if (!await requestCappedVoiceStop?.().catch(() => false)) {
      stop.abort();
    } else if (cappedVoiceStop === stop && !cappedVoiceStopTimer) {
      cappedVoiceStopTimer = setTimeout(() => stop.abort(), 8_000);
      cappedVoiceStopTimer.unref?.();
    }
    return { ok: true };
  });
  ipcMain.handle(DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL,
    async (event, request: unknown, ...extra: unknown[]) => {
      assertTrustedRenderer(event.senderFrame?.url ?? "");
      if (cappedVoiceStop) return { ok: false, code: "already_running" };
      if (extra.length || !request || typeof request !== "object" ||
          Array.isArray(request)) return { ok: false, code: "invalid_request" };
      const values = request as Record<string, unknown>;
      if (typeof values.preview_room_id === "string" && Object.keys(values).length === 1) {
        if (!desktopReleaseBuild || !app.isPackaged || !mainWindow ||
            mainWindow.isDestroyed() || mainWindow.webContents !== event.sender)
          return { ok: false, code: "service_unavailable" };
        try {
          const account = await resolveActiveDesktopAccount(runtime,
            event.sender.session, AbortSignal.timeout(5_000));
          if (account.accountType !== "user") return { ok: false, code: "account_unavailable" };
          const preview = await runtime.managedAiDeviceLinkClient
            .readCappedVoiceDestination(account.profileId, values.preview_room_id);
          const current = await resolveActiveDesktopAccount(runtime, event.sender.session,
            AbortSignal.timeout(5_000));
          return sameActiveDesktopAccountSession(account, current)
            ? { ok: true, preview } : { ok: false, code: "account_unavailable" };
        } catch {
          return { ok: false, code: "service_unavailable" };
        }
      }
      const live = values.billing_mode === "live";
      const projectContext = values.project_context === undefined ? undefined
        : readCappedMembershipVoiceContext(values.project_context);
      const approvedDestination = values.approved_destination === undefined ? undefined
        : readCappedMembershipVoiceDestination(values.approved_destination);
      const requestFields = approvedDestination
        ? "approved_destination,maximum_seconds,media_binding_id"
        : "contract_request_id,contract_review_revision,contract_task_ref,maximum_seconds,media_binding_id";
      if ((values.billing_mode !== undefined && !live) ||
          ((live || values.project_context !== undefined) && !projectContext) ||
          (values.approved_destination !== undefined &&
            (!live || !approvedDestination || !desktopReleaseBuild || !app.isPackaged)) ||
          Object.keys(values).filter(key => key !== "project_context" &&
            key !== "billing_mode").sort().join(",") !== requestFields ||
          (!approvedDestination && (typeof values.contract_request_id !== "string" ||
          !/^[0-9a-f-]{36}$/u.test(values.contract_request_id) ||
          typeof values.contract_review_revision !== "string" ||
          !/^[0-9a-f]{64}$/u.test(values.contract_review_revision) ||
          typeof values.contract_task_ref !== "string" ||
          !/^[A-Za-z0-9:_-]{8,200}$/u.test(values.contract_task_ref))) ||
          typeof values.media_binding_id !== "string" ||
          !/^shared_realtime_room:[0-9a-f-]{36}:[0-9a-f-]{36}$/u
            .test(values.media_binding_id) ||
          !Number.isSafeInteger(values.maximum_seconds) ||
          (values.maximum_seconds as number) < 1 ||
          (values.maximum_seconds as number) >
            (live ? CAPPED_MEMBERSHIP_PAID_VOICE_MAX_SECONDS : 3_600))
        return { ok: false, code: "invalid_request" };
      if ((!approvedDestination && !runtime.setupContractPackageIdentity) || !mainWindow ||
          mainWindow.isDestroyed() || mainWindow.webContents !== event.sender)
        return { ok: false, code: "contract_unavailable" };
      const stop = new AbortController();
      cappedVoiceStop = stop;
      try {
        const ownerSession = event.sender.session;
        const account = await resolveActiveDesktopAccount(runtime,
          ownerSession, AbortSignal.any([stop.signal, AbortSignal.timeout(5_000)]));
        if (account.accountType !== "user")
          return { ok: false, code: "account_unavailable" };
        if (approvedDestination && projectContext) {
          let timer: ReturnType<typeof setTimeout> | undefined;
          let finished = false;
          const accountCurrent = async () => {
            if (quitting || !mainWindow || mainWindow.isDestroyed() ||
                mainWindow.webContents !== event.sender ||
                !isTrustedRendererUrl(mainWindow.webContents.getURL(), runtime.origin))
              return false;
            const current = await resolveActiveDesktopAccount(runtime, ownerSession,
              AbortSignal.any([stop.signal, AbortSignal.timeout(2_000)]));
            return sameActiveDesktopAccountSession(account, current);
          };
          const check = () => {
            timer = setTimeout(async () => {
              if (!await accountCurrent().catch(() => false)) stop.abort();
              if (!finished && !stop.signal.aborted) check();
            }, 1_000);
            timer.unref?.();
          };
          check();
          try {
            const answer = await runtime.managedAiDeviceLinkClient.startCappedLive(account.profileId, {
              maximumSeconds: values.maximum_seconds as number,
              mediaBindingId: values.media_binding_id as string,
              billingMode: "live", projectContext, approvedDestination,
              contractSignal: stop.signal,
              registerStop: requestStop => { requestCappedVoiceStop = requestStop; },
            });
            if (stop.signal.aborted || !await accountCurrent().catch(() => false))
              return { ok: false, code: "outcome_unconfirmed", requestId: answer.requestId };
            return { ok: true, answer };
          } finally {
            finished = true;
            clearTimeout(timer);
          }
        }
        const identity = runtime.setupContractPackageIdentity!;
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
          parentSignal: stop.signal,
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
        const contractSignal = AbortSignal.any([review.signal, stop.signal]);
        if (contractSignal.aborted) {
          review.stop();
          return { ok: false, code: "contract_unavailable" };
        }
        try {
          const answer = await runtime.managedAiDeviceLinkClient
            .startCappedLive(account.profileId, {
              maximumSeconds: values.maximum_seconds as number,
              mediaBindingId, contractSignal,
              contractRequestId: values.contract_request_id as string,
              contractReviewRevision: values.contract_review_revision as string,
              contractTaskRef: values.contract_task_ref as string,
              contractDeviceRef: deviceRef,
              ...(projectContext ? { projectContext } : {}),
              ...(live ? { billingMode: "live", registerStop: (requestStop: () =>
                Promise<boolean>) => { requestCappedVoiceStop = requestStop; } } : {}),
            });
          const currentAccount = await resolveActiveDesktopAccount(runtime,
            ownerSession, AbortSignal.timeout(5_000)).catch(() => null);
          if (contractSignal.aborted || !currentAccount ||
              !sameActiveDesktopAccountSession(account, currentAccount))
            return { ok: false, code: "outcome_unconfirmed",
              requestId: answer.requestId };
          return { ok: true, answer };
        } finally { review.stop(); }
      } catch (error) {
        return error instanceof CappedMembershipNativeVoiceError
          ? { ok: false, code: error.code, requestId: error.requestId }
          : { ok: false, code: "service_unavailable" };
      } finally {
        clearTimeout(cappedVoiceStopTimer);
        cappedVoiceStopTimer = undefined;
        requestCappedVoiceStop = undefined;
        cappedVoiceStop = null;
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
      const isCurrent = () => !quitting && mainWindow === owner &&
        !owner.isDestroyed() && auth0ProfileAttempt === attempt;
      const resultUrl = (result: "linked" | "login_intent_expired" | "session_creation_failed") =>
        `${runtime.origin}/desktop?panels=account-session&focus=account-session&auth0_account=${result}`;
      await activeAuth0ProfileCallback?.close();
      activeAuth0ProfileCallback = null;
      const response = await fetch(`${runtime.origin}/api/auth/auth0/desktop-start`, {
        method: "POST",
        headers: { Accept: "application/json", [DESKTOP_SESSION_HEADER]: runtime.secret },
        signal: AbortSignal.timeout(DESKTOP_AUTH0_PROFILE_REQUEST_TIMEOUT_MS),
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
      const expiresAtMs = Date.parse(String(started.expires_at ?? ""));
      if (!isCurrent() || !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now())
        throw new Error("Browser profile sign-in has expired");
      let profileLease: Auth0LoopbackCallbackLease | null = null;
      if (runtime.port !== 1522) {
        profileLease = await startAuth0LoopbackCallback({
          expectedState: new URL(started.authorization_url).searchParams.get("state") ?? "",
          port: 1522,
          callbackPath: "/api/auth/auth0/callback",
          onCallback: async (callbackUrl) => {
            if (!isCurrent()) return;
            const callback = new URL(callbackUrl);
            const forwarded = await fetch(`${runtime.origin}${callback.pathname}${callback.search}`, {
              headers: { [DESKTOP_SESSION_HEADER]: runtime.secret },
              redirect: "manual",
              signal: AbortSignal.timeout(DESKTOP_AUTH0_PROFILE_REQUEST_TIMEOUT_MS),
            }).catch(() => null);
            // A failed read can hide a callback the service is still processing.
            // The claim proves success without resending the one-use OAuth code.
            if (!isCurrent() || !forwarded || forwarded.ok || forwarded.status >= 500) return;
            ++auth0ProfileAttempt;
            void owner.loadURL(resultUrl("session_creation_failed"));
          },
        });
        if (!isCurrent()) {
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
      const claimBody = JSON.stringify({ claim_ref: started.claim_ref });
      void (async () => {
        try {
          const claim = await waitForDesktopAuth0ProfileClaim({
            expiresAtMs,
            isCurrent,
            read: signal => fetch(`${runtime.origin}/api/auth/auth0/desktop-claim`, {
              method: "POST",
              headers: { Accept: "application/json", "Content-Type": "application/json",
                [DESKTOP_SESSION_HEADER]: runtime.secret },
              body: claimBody,
              signal,
            }),
          });
          if (!isCurrent() || claim.status === "cancelled") return;
          if (claim.status === "linked") {
            await owner.webContents.session.cookies.set({ url: runtime.origin,
              name: "helix_session", value: claim.sessionId, path: "/", httpOnly: true,
              sameSite: "lax", expirationDate: Date.now() / 1000 + 7 * 24 * 60 * 60 });
          }
          if (isCurrent()) await owner.loadURL(resultUrl(claim.status));
        } finally {
          if (profileLease && activeAuth0ProfileCallback === profileLease) {
            activeAuth0ProfileCallback = null;
            await profileLease.close();
          }
        }
      })().catch(() => {
        if (isCurrent()) void owner.loadURL(resultUrl("session_creation_failed"));
      });
      return Object.freeze({ opened: true });
    },
  );
  ipcMain.handle(
    DESKTOP_AUTH0_ACCOUNT_LINK_OPEN_CHANNEL,
    async (event, authorizationUrl: unknown, browser: unknown = "default") => {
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
        if(browser==="default")await shell.openExternal(authorizationUrl);
        else await openSelectedBrowser(browser,authorizationUrl);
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
    const saves = path.join(app.getPath("appData"), ".minecraft", "saves");
    const suggested = await suggestSpikeWorld(saves);
    const selection = await dialog.showOpenDialog({
      title: "Select the integrated Minecraft world",
      defaultPath: suggested ?? saves,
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
  return account=>{
    if (!quitting && managedSpikeAccess && account.accountType==="user")
      subscriberTranscript.recoverApprovedReviews(account.profileId,account.sessionId);
  };
};

const createMainWindow = async (runtime: DesktopRuntime,restoreReviews:RestoreSubscriberReviews): Promise<void> => {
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
  const roomAuthority = resolveDesktopRoomAuthority(
    desktopAuth0Environment.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN,
    desktopAuth0Environment.HELIX_AGENT_OAUTH_AUDIENCE,
  );
  const restoreSignedInRoomGrant = async () => {
    if (!roomAuthority ||
        window.isDestroyed() || !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) return;
    try {
      const signal = AbortSignal.timeout(15_000);
      const account = await resolveActiveDesktopAccount(runtime, privateSession, signal);
      if (window.isDestroyed() || !isTrustedRendererUrl(window.webContents.getURL(), runtime.origin)) return;
      const response = await personalMcpP1AuthenticatedLoopbackFetch(
        new URL(DESKTOP_AUTH0_ROOM_CONNECTION_STATUS_PATH, runtime.origin), account.sessionId, {
          method: "GET", cache: "no-store", credentials: "include", signal,
          headers: { Accept: "application/json" },
        }, runtime.secret);
      await response.body?.cancel();
      if (response.ok && managedSpikeAccess && account.accountType==="user" &&
          await readActiveDesktopSessionCookie(()=>privateSession.cookies.get({url:runtime.origin,name:"helix_session"}))===account.sessionId &&
          !quitting && mainWindow===window && !window.isDestroyed() &&
          isTrustedRendererUrl(window.webContents.getURL(),runtime.origin)) restoreReviews(account);
    } catch {
      // The room panel still reports the current reason if recovery needs attention.
    }
  };
  const onAccountCookieChanged = (_event: unknown, cookie: Electron.Cookie,
    _cause: string, removed: boolean) => {
    if (!removed && cookie.name === "helix_session" &&
        cookie.domain === new URL(runtime.origin).hostname) void restoreSignedInRoomGrant();
  };
  privateSession.cookies.on("changed", onAccountCookieChanged);
  window.webContents.on("did-finish-load", () => {
    recordLoad({ kind: "load_finished" });
    void restoreSignedInRoomGrant();
  });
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
    privateSession.cookies.removeListener("changed", onAccountCookieChanged);
    stopFriendPublisherTiming?.();
    invalidatePrivateEnvironment();
    texturePackOverlayController?.stop("main_window_closed");
    stopEnvironmentMissionHud?.();
    stopMessageCloud?.();
    if (mainWindow === window) mainWindow = null;
  });

  mainWindow = window;
  window.webContents.on("did-stop-loading", () => flushRemoteWorkLaunch(window, runtime.origin));
  recordLoad({ kind: "load_started" });
  try {
    const launch = pendingRemoteWorkLaunch;
    pendingRemoteWorkLaunch = null;
    const initialPath = launch ? remoteWorkDesktopWorkspacePath(launch)
      : organicMinecraftTestLaunch ? "/desktop?panels=organic-interfaces&focus=organic-interfaces" : "/desktop";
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
    const remoteWork = readSingleRemoteWorkLaunch(commandLine);
    if (remoteWork && !callbackUrl) {
      pendingRemoteWorkLaunch = remoteWork;
      if (mainWindow && desktopRuntime) flushRemoteWorkLaunch(mainWindow, desktopRuntime.origin);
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
      const windowPreview = windowPreviewCaptureEnabled
        ? installWindowPreviewCapture(session.defaultSession,
          () => mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : undefined,
          () => desktopRuntime?.origin, !desktopReleaseBuild)
        : undefined;
      installDesktopSessionSecurity(session.defaultSession, {
        getTrustedRendererOrigin: () => desktopRuntime?.origin ?? null,
        allowsWindowPreviewCapture: windowPreview?.allowsCapture,
        allowsWindowPreviewPointerLock: windowPreview?.allowsPointerLock,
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
      const restoreReviews=registerDesktopIpc(desktopRuntime, codexIntegration, mcpTunnelController);
      await createMainWindow(desktopRuntime,restoreReviews);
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

