import { contextBridge, ipcRenderer } from "electron";
import { DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL,
  DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL,
  DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL } from "./channels";
declare const __CASIMIR_PRIVATE_LOCAL_MVP__: boolean;
import { installPrivateEnvironmentRevocation } from "./environment-private-revocation";
import {
  DESKTOP_LIVE_CONNECTION_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL,
  DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL,
  DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL,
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
  DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL,
  DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL,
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
  DESKTOP_UPDATE_CHECK_CHANNEL,
  DESKTOP_UPDATE_DOWNLOAD_CHANNEL,
  DESKTOP_UPDATE_INSTALL_CHANNEL,
  DESKTOP_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_STATE_CHANNEL,
  DESKTOP_PRIVATE_DEV_UPDATE_RESTART_CHANNEL,
} from "./channels";

const desktopBridge = Object.freeze({
  authorizeResponsesActionChoiceOnce: () =>
    ipcRenderer.invoke(DESKTOP_RESPONSES_ACTION_ONCE_CHANNEL),
  responsesActionSession: (action: "state" | "approve" | "stop") =>
    ipcRenderer.invoke(DESKTOP_RESPONSES_ACTION_SESSION_CHANNEL, action),
  localDeveloperAccess: (action: unknown, argument?: unknown) => argument === undefined
    ? ipcRenderer.invoke(DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL, action)
    : ipcRenderer.invoke(DESKTOP_LOCAL_DEVELOPER_ACCESS_CHANNEL, action, argument),
  liveConnection: (request: unknown) => ipcRenderer.invoke(DESKTOP_LIVE_CONNECTION_CHANNEL, request),
  readCivilizationMapsBrowserKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_READ_CHANNEL),
  saveCivilizationMapsBrowserKey: (key: unknown) => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_SAVE_CHANNEL, key),
  clearCivilizationMapsBrowserKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_MAPS_BROWSER_KEY_CLEAR_CHANNEL),
  getCivilizationRoutesKeyState: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_STATE_CHANNEL),
  saveCivilizationRoutesKey: (key: unknown) => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_SAVE_CHANNEL, key),
  clearCivilizationRoutesKey: () => ipcRenderer.invoke(DESKTOP_CIVILIZATION_ROUTES_KEY_CLEAR_CHANNEL),
  saveSolarObservation: (text: unknown) => ipcRenderer.invoke(DESKTOP_SOLAR_OBSERVATION_SAVE_CHANNEL, text),
  getPrivateEnvironmentState: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_STATE_CHANNEL),
  installPrivateEnvironmentPackage: () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_INSTALL_CHANNEL),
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
  managedAiDeviceLink: (action: "inspect" | "start" | "check" | "disconnect") =>
    ipcRenderer.invoke(DESKTOP_MANAGED_AI_DEVICE_LINK_CHANNEL, action),
  managedAiTextTurn: (prompt: string) =>
    ipcRenderer.invoke(DESKTOP_MANAGED_AI_TEXT_TURN_CHANNEL, prompt),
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
  openAuth0AccountLink: (authorizationUrl: unknown) =>
    ipcRenderer.invoke(
      DESKTOP_AUTH0_ACCOUNT_LINK_OPEN_CHANNEL,
      authorizationUrl,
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
  // This stored-turn reader is a private local preview. Ordinary packages
  // expose only the honest Message Codex task-report cloud.
  ...(__CASIMIR_PRIVATE_LOCAL_MVP__ ? {
    showCodexMirror: (selection: unknown) =>
      ipcRenderer.invoke(DESKTOP_CODEX_MIRROR_SHOW_CHANNEL, selection),
    readCodexMirror: (selection: unknown) =>
      ipcRenderer.invoke(DESKTOP_CODEX_MIRROR_READ_CHANNEL, selection),
  } : {}),
  codexStreamGrants: (request: unknown) =>
    ipcRenderer.invoke(DESKTOP_CODEX_STREAM_GRANTS_CHANNEL, request),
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
    const handler = (_event: Electron.IpcRendererEvent, state: unknown) =>
      listener(state);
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

installPrivateEnvironmentRevocation(window, () => ipcRenderer.invoke(DESKTOP_PRIVATE_ENVIRONMENT_INVALIDATE_CHANNEL));
contextBridge.exposeInMainWorld("casimirDesktop", desktopBridge);
