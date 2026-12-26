import { contextBridge, ipcRenderer } from "electron";
import { DESKTOP_WINDOW_PREVIEW_CHANNEL } from "./channels";
import { DESKTOP_READ_SPIKE_WORLD_PLAN_CHANNEL } from "./channels";
import { DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL,
  DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL,
  DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL } from "./channels";
import { DESKTOP_DISCORD_ISOLATED_TRANSCRIPTION_CHANNEL } from "./channels";
declare const __CASIMIR_DESKTOP_RELEASE__: boolean;
declare const __CASIMIR_PRIVATE_LOCAL_MVP__: boolean;
declare const __CASIMIR_WINDOW_PREVIEW_CAPTURE__: boolean;
declare const __CASIMIR_CODEX_MIRROR_ENABLED__: boolean;
declare const __CASIMIR_LOCAL_DEVELOPER_ACCESS__: boolean;
import { installPrivateEnvironmentRevocation } from "./environment-private-revocation";
import { DESKTOP_REVIEWED_CONNECTOR_IMPORT_STATE_CHANNEL, DESKTOP_REVIEWED_CONNECTOR_IMPORT_CHANNEL,
  DESKTOP_REVIEWED_CONNECTOR_REMOVE_CHANNEL, DESKTOP_REVIEWED_CONNECTOR_IMPORT_INVALIDATE_CHANNEL } from "./channels";
import {
  DESKTOP_LOCAL_MUSIC_CHANNEL,
  DESKTOP_LIVE_CONNECTION_CHANNEL,
  DESKTOP_SOLAR_EDITORIAL_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL,
  DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL,
  DESKTOP_SOLAR_ROB_PFSS_VIEW_SAVE_CHANNEL,
  DESKTOP_SOLAR_ROB_IMAGE_ENDPOINT_SAVE_CHANNEL,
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
  DESKTOP_RUNTIME_SNAPSHOT_CHANNEL,
  DESKTOP_ROOM_SERVICE_OPEN_CHANNEL,
  DESKTOP_PUBLISHER_ACCOUNT_OPEN_CHANNEL,
  DESKTOP_REMOTE_WORK_APPROVAL_OPEN_CHANNEL,
  DESKTOP_REMOTE_WORK_JOBS_OPEN_CHANNEL,
  DESKTOP_REMOTE_WORK_LAUNCH_CHANNEL,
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
  DESKTOP_UPDATE_CHECK_CHANNEL,
  DESKTOP_UPDATE_DOWNLOAD_CHANNEL,
  DESKTOP_UPDATE_INSTALL_CHANNEL,
  DESKTOP_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_RESTART_CHANNEL,
} from "./channels";

const desktopBridge = Object.freeze({
  ...(process.platform === "win32" && typeof __CASIMIR_WINDOW_PREVIEW_CAPTURE__ !== "undefined" &&
    __CASIMIR_WINDOW_PREVIEW_CAPTURE__ ? {
      windowPreview: (action: string, url?: string, data?: unknown) =>
        ipcRenderer.invoke(DESKTOP_WINDOW_PREVIEW_CHANNEL, action, url, data),
    } : {}),
  localMusic: (request: unknown) => ipcRenderer.invoke(DESKTOP_LOCAL_MUSIC_CHANNEL, request),
  authorizeResponsesActionChoiceOnce: () =>
    ipcRenderer.invoke(DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL),
  responsesActionSession: (action: "state" | "approve" | "approveContract" | "stop",
    requestId?: string) => requestId === undefined
    ? ipcRenderer.invoke(DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL, action)
    : ipcRenderer.invoke(DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL, action, requestId),
  transcribeIsolatedDiscordSegment: (request: unknown) =>
    ipcRenderer.invoke(DESKTOP_DISCORD_ISOLATED_TRANSCRIPTION_CHANNEL, request),
  ...(typeof __CASIMIR_LOCAL_DEVELOPER_ACCESS__ !== "undefined" && __CASIMIR_LOCAL_DEVELOPER_ACCESS__
    ? { localDeveloperAccess: (action: unknown, argument?: unknown) => argument === undefined
        ? ipcRenderer.invoke(DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL, action)
        : ipcRenderer.invoke(DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL, action, argument) }
    : {}),
  liveConnection: (request: unknown) => ipcRenderer.invoke(DESKTOP_LIVE_CONNECTION_CHANNEL, request),
  solarEditorial: (request: unknown) => ipcRenderer.invoke(DESKTOP_SOLAR_EDITORIAL_CHANNEL, request),
  readCivilizationMapsBrowserKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL),
  saveCivilizationMapsBrowserKey: (key: unknown) => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL, key),
  clearCivilizationMapsBrowserKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL),
  getCivilizationRoutesKeyState: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL),
  saveCivilizationRoutesKey: (key: unknown) => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL, key),
  clearCivilizationRoutesKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL),
  saveSolarObservation: (text: unknown) => ipcRenderer.invoke(DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL, text),
  saveSolarRobPfssView: (text: unknown) => ipcRenderer.invoke(DESKTOP_SOLAR_ROB_PFSS_VIEW_SAVE_CHANNEL, text),
  saveSolarRobImageEndpoints: (text: unknown) => ipcRenderer.invoke(DESKTOP_SOLAR_ROB_IMAGE_ENDPOINT_SAVE_CHANNEL, text),
  getPrivateEnvironmentState: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_STATE_CHANNEL),
  installPrivateEnvironmentPackage: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_INSTALL_CHANNEL),
  getReviewedConnectorImportState: () => ipcRenderer.invoke(DESKTOP_REVIEWED_CONNECTOR_IMPORT_STATE_CHANNEL),
  importReviewedConnectorPackage: () => ipcRenderer.invoke(DESKTOP_REVIEWED_CONNECTOR_IMPORT_CHANNEL),
  removeReviewedConnectorPackage: () => ipcRenderer.invoke(DESKTOP_REVIEWED_CONNECTOR_REMOVE_CHANNEL),
  invalidateReviewedConnectorImport: () => ipcRenderer.invoke(DESKTOP_REVIEWED_CONNECTOR_IMPORT_INVALIDATE_CHANNEL),
  getPrivateEnvironmentRemovalState: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_REMOVAL_STATE_CHANNEL),
  removePrivateEnvironmentPackage: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_REMOVE_CHANNEL),
  preparePrivateClock: () => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_PREPARE_CHANNEL),
  observePrivateClock: (request: unknown) => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_OBSERVE_CHANNEL, request),
  recoverPrivateClockObservation: (request?: unknown) => request === undefined
    ? ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_HISTORY_CHANNEL) : ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_HISTORY_CHANNEL, request),
  stopPrivateClock: () => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_STOP_CHANNEL),
  getPrivateClockMcpPermission: () => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_PERMISSION_CHANNEL),
  grantPrivateClockMcpPermission: (installationRef: string) => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_GRANT_CHANNEL, installationRef),
  revokePrivateClockMcpPermission: () => ipcRenderer.invoke(DESKTOP_PRIVATE_CLOCK_REVOKE_CHANNEL),
  openRoomService: (input: unknown) => ipcRenderer.invoke(DESKTOP_ROOM_SERVICE_OPEN_CHANNEL, input),
  openPublisherAccount: () => ipcRenderer.invoke(DESKTOP_PUBLISHER_ACCOUNT_OPEN_CHANNEL),
  openRemoteWorkJobs: () => ipcRenderer.invoke(DESKTOP_REMOTE_WORK_JOBS_OPEN_CHANNEL),
  openRemoteWorkApproval: (requestId: string) => ipcRenderer.invoke(DESKTOP_REMOTE_WORK_APPROVAL_OPEN_CHANNEL, requestId),
  onRemoteWorkLaunch: (listener: (launch: unknown) => void) => {
    remoteWorkLaunchListeners.add(listener);
    if (pendingRemoteWorkLaunch !== undefined) {
      const launch = pendingRemoteWorkLaunch;
      pendingRemoteWorkLaunch = undefined;
      listener(launch);
    }
    return () => { remoteWorkLaunchListeners.delete(listener); };
  },
  readCodexPlayChat: (requestId: string, sessionId: string) =>
    ipcRenderer.invoke(DESKTOP_CODEX_PLAY_CHAT_READ_CHANNEL, requestId, sessionId),
  managedAiDeviceLink: (action: "inspect" | "start" | "check" | "disconnect") =>
    ipcRenderer.invoke(DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL, action),
  personalMcpDeviceRegistration: (action: "inspect" | "start" | "check") =>
    ipcRenderer.invoke(DESKTOP_PERSONAL_MCP_DEVICE_REGISTRATION_CHANNEL, action),
  personalMcpP1Connection: (action: "inspect" | "start" | "resume" | "completion") =>
    ipcRenderer.invoke(DESKTOP_PERSONAL_MCP_P1_CONNECTION_CHANNEL, action),
  recoverCodexGoal: process.platform === "win32" ? (requestId?: string) =>
    ipcRenderer.invoke(DESKTOP_PERSONAL_MCP_P1_CONNECTION_CHANNEL, "recover_goal",
      ...(requestId === undefined ? [] : [requestId])) : undefined,
  onPersonalMcpP1Completion: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) => listener(state);
    ipcRenderer.on(DESKTOP_PERSONAL_MCP_P1_COMPLETION_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_PERSONAL_MCP_P1_COMPLETION_CHANNEL, handler);
  },
  managedAiTextTurn: (prompt: string) =>
    ipcRenderer.invoke(DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL, prompt),
  cappedMembershipStatus: () =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_STATUS_CHANNEL),
  cappedMembershipTextTurn: (prompt: string) =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_TEXT_TURN_CHANNEL, prompt),
  cappedMembershipAgentProbe: () =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_AGENT_PROBE_CHANNEL),
  cappedMembershipAgentBrief: (job: unknown) =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_AGENT_BRIEF_CHANNEL, job),
  sortMarkedChestsUsingMembership: (requestId: string, item: string) =>
    ipcRenderer.invoke(DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL, requestId, { operation: "subscriber_storage_sort", item }),
  ...(typeof __CASIMIR_DESKTOP_RELEASE__ !== "undefined" && __CASIMIR_DESKTOP_RELEASE__ ||
      typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? {
    subscriberAgentChat: (conversation: string, input: unknown) => ipcRenderer.invoke(DESKTOP_SUBSCRIBER_AGENT_CHAT_CHANNEL, conversation, input),
    onSubscriberChatChanged: (listener: () => void) => {
      const handler = () => listener();
      ipcRenderer.on(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL, handler);
      return () => ipcRenderer.removeListener(DESKTOP_SUBSCRIBER_CHAT_CHANGED_CHANNEL, handler);
    },
    reviewSubscriberStorage: (requestId: string, conversation: string, turnId: string) =>
      ipcRenderer.invoke(DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL, requestId, { operation: "discover_storage_for_chat", conversation, turnId }),
    surveySubscriberStorage: (requestId: string, conversation: string, turnId: string) =>
      ipcRenderer.invoke(DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL, requestId, { operation: "survey_storage_for_chat", conversation, turnId }),
  } : {}),
  readSpikeWorldPlan: () => ipcRenderer.invoke(DESKTOP_READ_SPIKE_WORLD_PLAN_CHANNEL),
  ...(typeof __CASIMIR_PRIVATE_LOCAL_MVP__ !== "undefined" && __CASIMIR_PRIVATE_LOCAL_MVP__ ? {
    subscriberMicrophonePreview: true,
    privateSpikePlan: (requestId: string, job: unknown) => ipcRenderer.invoke(DESKTOP_PRIVATE_SPIKE_PLAN_CHANNEL, requestId, job),
  } : {}),
  cappedMembershipVoiceStart: (request: unknown) =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL, request),
  cappedMembershipVoiceDestination: (roomId: string) =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_VOICE_START_CHANNEL, { preview_room_id: roomId }),
  cappedMembershipVoiceStop: () =>
    ipcRenderer.invoke(DESKTOP_CAPPED_MEMBERSHIP_VOICE_STOP_CHANNEL),
  getRuntimeSnapshot: () =>
    ipcRenderer.invoke(DESKTOP_RUNTIME_SNAPSHOT_CHANNEL),
  getUpdateState: () => ipcRenderer.invoke(DESKTOP_UPDATE_STATE_CHANNEL),
  checkForUpdates: () => ipcRenderer.invoke(DESKTOP_UPDATE_CHECK_CHANNEL),
  downloadUpdate: () => ipcRenderer.invoke(DESKTOP_UPDATE_DOWNLOAD_CHANNEL),
  installUpdate: () => ipcRenderer.invoke(DESKTOP_UPDATE_INSTALL_CHANNEL),
  getPrivateDevUpdateState: () => ipcRenderer.invoke(DESKTOP_PRIVATE_DEV_UPDATE_STATE_CHANNEL),
  restartIntoPrivateDevUpdate: () => ipcRenderer.invoke(DESKTOP_PRIVATE_DEV_UPDATE_RESTART_CHANNEL),
  getCodexPluginState: () =>
    ipcRenderer.invoke(DESKTOP_CODEX_PLUGIN_STATE_CHANNEL),
  openCodexPlugin: () =>
    ipcRenderer.invoke(DESKTOP_CODEX_PLUGIN_OPEN_CHANNEL),
  getMcpTunnelState: () =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_STATE_CHANNEL),
  configureMcpTunnel: (input: unknown) =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_CONFIGURE_CHANNEL, input),
  startMcpTunnel: (input?: unknown) =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_START_CHANNEL, input),
  stopMcpTunnel: () =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_STOP_CHANNEL),
  clearMcpTunnel: () =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_CLEAR_CHANNEL),
  openMcpTunnelAdmin: () =>
    ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_OPEN_ADMIN_CHANNEL),
  getMinecraftRunProfile: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_RUN_PROFILE_STATE_CHANNEL),
  selectMinecraftRunProfile: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_RUN_PROFILE_SELECT_CHANNEL),
  selectMinecraftPlayerProfile: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_PLAYER_PROFILE_SELECT_CHANNEL),
  clearMinecraftRunProfile: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_RUN_PROFILE_CLEAR_CHANNEL),
  getMinecraftIntegratedWorld: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_INTEGRATED_WORLD_STATE_CHANNEL),
  selectMinecraftIntegratedWorld: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_INTEGRATED_WORLD_SELECT_CHANNEL),
  clearMinecraftIntegratedWorld: () =>
    ipcRenderer.invoke(DESKTOP_MINECRAFT_INTEGRATED_WORLD_CLEAR_CHANNEL),
  openAuth0AccountLink: (authorizationUrl: unknown, browser?: string) =>
    ipcRenderer.invoke(
      DESKTOP_AUTH0_ACCOUNT_LINK_OPEN_CHANNEL,
      authorizationUrl, browser,
    ),
  openAuth0ProfileSignIn: () =>
    ipcRenderer.invoke(DESKTOP_AUTH0_PROFILE_SIGN_IN_CHANNEL),
  openAuth0StepUp: (authorizationUrl: unknown) =>
    ipcRenderer.invoke(DESKTOP_AUTH0_STEP_UP_OPEN_CHANNEL, authorizationUrl),
  openRobinhoodOAuth: (authorizationUrl: unknown) =>
    ipcRenderer.invoke(
      DESKTOP_ROBINHOOD_OAUTH_OPEN_CHANNEL,
      authorizationUrl,
    ),
  getRealtimeTexturePackState: () =>
    ipcRenderer.invoke(DESKTOP_TEXTURE_PACK_STATE_CHANNEL),
  showRealtimeTexturePackOverlay: (config: unknown) =>
    ipcRenderer.invoke(DESKTOP_TEXTURE_PACK_SHOW_CHANNEL, config),
  updateRealtimeTexturePackFrame: (frame: unknown) =>
    ipcRenderer.invoke(DESKTOP_TEXTURE_PACK_FRAME_CHANNEL, frame),
  revealRealtimeTexturePackOriginal: (reveal: boolean) =>
    ipcRenderer.invoke(DESKTOP_TEXTURE_PACK_REVEAL_CHANNEL, reveal),
  stopRealtimeTexturePackOverlay: () =>
    ipcRenderer.invoke(DESKTOP_TEXTURE_PACK_STOP_CHANNEL),
  showEnvironmentMissionHud: (selection: unknown) =>
    ipcRenderer.invoke(DESKTOP_ENVIRONMENT_MISSION_HUD_SHOW_CHANNEL, selection),
  stopEnvironmentMissionHud: () =>
    ipcRenderer.invoke(DESKTOP_ENVIRONMENT_MISSION_HUD_STOP_CHANNEL),
  showMessageCloud: (frame: unknown) =>
    ipcRenderer.invoke(DESKTOP_MESSAGE_CLOUD_SHOW_CHANNEL, frame),
  // The signed P1 build exposes these controls only with a compiled public
  // domain key. Main still verifies the exact owner binding for every read.
  ...(__CASIMIR_CODEX_MIRROR_ENABLED__ ? {
    showCodexMirror: (selection: unknown) =>
      ipcRenderer.invoke(DESKTOP_CODEX_MIRROR_SHOW_CHANNEL, selection),
    readCodexMirror: (selection: unknown) =>
      ipcRenderer.invoke(DESKTOP_CODEX_MIRROR_READ_CHANNEL, selection),
  } : {}),
  codexStreamGrants: (request: unknown) =>
    ipcRenderer.invoke(DESKTOP_CODEX_STREAM_GRANTS_CHANNEL, request),
  setFriendPublisherActive: (active: boolean) =>
    ipcRenderer.invoke(DESKTOP_FRIEND_PUBLISHER_TIMING_CHANNEL, active),
  onFriendStreamAgentControl: (listener: (command: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, command: unknown) => listener(command);
    ipcRenderer.on(DESKTOP_FRIEND_STREAM_AGENT_COMMAND_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_FRIEND_STREAM_AGENT_COMMAND_CHANNEL, handler);
  },
  ackFriendStreamAgentControl: (ack: unknown) =>
    ipcRenderer.invoke(DESKTOP_FRIEND_STREAM_AGENT_ACK_CHANNEL, ack),
  personalDiscordStream: (request: unknown) =>
    ipcRenderer.invoke(DESKTOP_DISCORD_PERSONAL_STREAM_CHANNEL, request),
  stopMessageCloud: () => ipcRenderer.invoke(DESKTOP_MESSAGE_CLOUD_STOP_CHANNEL),
  getMessageCloudStatus: () => ipcRenderer.invoke(DESKTOP_MESSAGE_CLOUD_STATUS_CHANNEL),
  onMessageCloudState: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) => listener(state);
    ipcRenderer.on(DESKTOP_MESSAGE_CLOUD_STATE_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_MESSAGE_CLOUD_STATE_CHANNEL, handler);
  },
  onRealtimeTexturePackState: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(DESKTOP_TEXTURE_PACK_STATE_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_TEXTURE_PACK_STATE_CHANNEL, handler);
  },
  onAuth0AccountLinkCompletion: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_CHANNEL, handler);
    return () =>
      ipcRenderer.removeListener(
        DESKTOP_AUTH0_ACCOUNT_LINK_COMPLETION_CHANNEL,
        handler,
      );
  },
  onAuth0StepUpCompletion: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(DESKTOP_AUTH0_STEP_UP_COMPLETION_CHANNEL, handler);
    return () =>
      ipcRenderer.removeListener(DESKTOP_AUTH0_STEP_UP_COMPLETION_CHANNEL, handler);
  },
  onMcpTunnelState: (listener: (state: unknown) => void) => {
    const handler = () => {
      void ipcRenderer.invoke(DESKTOP_MCP_TUNNEL_STATE_CHANNEL)
        .then(listener)
        .catch(() => undefined);
    };
    ipcRenderer.on(DESKTOP_MCP_TUNNEL_STATE_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_MCP_TUNNEL_STATE_CHANNEL, handler);
  },
  onWorkstationGuidance: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL, handler);
    return () =>
      ipcRenderer.removeListener(DESKTOP_WORKSTATION_GUIDANCE_CHANNEL, handler);
  },
  getPendingWorkstationGuidance: () =>
    ipcRenderer.invoke(DESKTOP_WORKSTATION_GUIDANCE_PENDING_CHANNEL),
  onUpdateState: (listener: (state: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
    ipcRenderer.on(DESKTOP_UPDATE_STATE_CHANNEL, handler);
    return () => ipcRenderer.removeListener(DESKTOP_UPDATE_STATE_CHANNEL, handler);
  },
});

installPrivateEnvironmentRevocation(window, () => Promise.all([
  ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_INVALIDATE_CHANNEL),
  ipcRenderer.invoke(DESKTOP_REVIEWED_CONNECTOR_IMPORT_INVALIDATE_CHANNEL),
]));
const remoteWorkLaunchListeners = new Set<(launch: unknown) => void>();
let pendingRemoteWorkLaunch: unknown;
ipcRenderer.on(DESKTOP_REMOTE_WORK_LAUNCH_CHANNEL, (_event, launch: unknown) => {
  if (!remoteWorkLaunchListeners.size) pendingRemoteWorkLaunch = launch;
  else remoteWorkLaunchListeners.forEach(listener => listener(launch));
});

contextBridge.exposeInMainWorld("casimirDesktop", desktopBridge);
