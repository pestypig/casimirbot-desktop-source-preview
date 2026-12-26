import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { G8_PRIVATE_REPLIT_ORIGIN } from "../../../shared/helix-g8-replit-access";
import { isSignedP1SetupContractEnabled } from
  "./personal-mcp-p1-release-config";

const INHERITED_DESKTOP_SERVICE_KEYS = [
  "SystemRoot",
  "WINDIR",
  "COMSPEC",
  "PATHEXT",
  "PATH",
  "TEMP",
  "TMP",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "PROGRAMDATA",
  "PROCESSOR_ARCHITECTURE",
  "NUMBER_OF_PROCESSORS",
] as const;

// These are public verifier identifiers, never OAuth client secrets or tokens.
// Private builds may inherit them from a developer environment. Signed builds
// supply the pinned public profile before this service environment is built.
const INHERITED_DESKTOP_OAUTH_PUBLIC_KEYS = [
  "HELIX_AGENT_OAUTH_ISSUER",
  "HELIX_AGENT_OAUTH_AUDIENCE",
  "HELIX_AGENT_OAUTH_JWKS_URL",
  "HELIX_AGENT_OAUTH_PROVIDER",
  "HELIX_AGENT_OAUTH_ALGORITHMS",
  "HELIX_AGENT_OAUTH_TENANT_CLAIM",
  "HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID",
  "HELIX_AGENT_OAUTH_LINK_SCOPE",
  "HELIX_FRIENDS_PARTIES_COORDINATION_ORIGIN",
  // Public room-service origin, validated against the OAuth audience before
  // explicit room authorization. No access token is inherited.
  "HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN",
] as const;

// Developer access remains an exact server-side identity allowlist. This is
// privileged workstation policy rather than a credential: the desktop host
// may inherit it for a developer pilot, but it must never synthesize a
// developer identity or default public accounts to developer.
const INHERITED_DESKTOP_ACCOUNT_POLICY_KEYS = [
  "HELIX_DEVELOPER_PROFILE_IDS",
  // Credential-free, hash-pinned C3 developer acceptance evidence may live
  // outside the packaged runtime. The reader still constrains every file to
  // the canonical root and admits only the exact developer profile in config.
  "HELIX_PRIVATE_COMPANION_C3_WORKSPACE_ROOT",
  // Opt-in private package install lane; no public/runtime authority.
  "HELIX_PRIVATE_ENVIRONMENT_HOME",
] as const;

/** The room service may receive a room OAuth bearer, so its destination must
 * be the exact HTTPS origin named by the public verifier audience. */
export const resolveDesktopRoomAuthority = (
  originValue: string | null | undefined,
  audienceValue: string | null | undefined,
): string | null => {
  const origin = originValue?.trim() ?? "";
  const audience = audienceValue?.trim() ?? "";
  if (!origin || !audience) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.username || url.password ||
        url.pathname !== "/" || url.search || url.hash ||
        audience !== `${url.origin}/mcp`) return null;
    return url.origin;
  } catch { return null; }
};

export const DESKTOP_LOCAL_DATABASE_RELATIVE_PATH = path.join(
  "state",
  "helix-local-pg-mem.json",
);

const privateWorkPilots = {
  simulator: {
    flag: "CASIMIR_REMOTE_WORK_PILOT",
    file: "remote-work-simulator.json",
    shop: "shopProfileId",
    operator: "operatorProfileId",
  },
  bounty: {
    flag: "CASIMIR_SPIKE_BOUNTY_PILOT",
    file: "spike-bounty-pilot.json",
    shop: "requesterProfileId",
    operator: "workerProfileId",
  },
} as const;

function privateWorkPair(pilot: keyof typeof privateWorkPilots, userDataPath: string, env: NodeJS.ProcessEnv) {
  const settings = privateWorkPilots[pilot];
  let shop: unknown;
  let operator: unknown;
  if (env[settings.flag] !== undefined) {
    if (env[settings.flag] !== "1") return null;
    shop = env.CASIMIR_REMOTE_WORK_PILOT_SHOP_PROFILE;
    operator = env.CASIMIR_REMOTE_WORK_PILOT_OPERATOR_PROFILE;
  } else {
    const file = path.join(userDataPath, "state", settings.file);
    try {
      const info = statSync(file);
      if (!info.isFile() || info.size > 4096) return null;
      const config = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/u, ""));
      shop = config[settings.shop];
      operator = config[settings.operator];
    } catch { return null; }
  }
  const validProfile = (value: unknown): value is string =>
    typeof value === "string" && /^[^\s\u0000-\u001f\u007f]{1,256}$/u.test(value);
  return validProfile(shop) && validProfile(operator) && shop !== operator ? { shop, operator } : null;
}

export function resolveDesktopServiceHeapLimitMb(userDataPath: string): number {
  try {
    const snapshotPath = path.join(userDataPath, DESKTOP_LOCAL_DATABASE_RELATIVE_PATH);
    const snapshot = statSync(snapshotPath, { throwIfNoEntry: false });
    // During cold restore, the snapshot text and decoded rows briefly coexist.
    if (snapshot?.isFile() && snapshot.size >= 256 * 1024 * 1024) return 1_536;
  } catch {
    // Let the service report file access errors through its startup journal.
  }
  return 1_024;
}

export const DESKTOP_LOCAL_MINECRAFT_PROFILES_RELATIVE_PATH = path.join(
  "state",
  "local-minecraft-run-profiles.json",
);
export const DESKTOP_LOCAL_MINECRAFT_INTEGRATED_WORLDS_RELATIVE_PATH = path.join(
  "state",
  "local-minecraft-integrated-world-profiles.json",
);

export const resolveDesktopUserDataOverride = (
  value: string | null | undefined,
): string | null => {
  const configured = value?.trim() ?? "";
  if (!configured) return null;
  if (!/^[a-zA-Z]:[\\/]/.test(configured) || configured.startsWith("\\\\")) {
    throw new Error(
      "Desktop user-data override must be an absolute local Windows drive path",
    );
  }
  return path.win32.resolve(configured);
};

export const buildDesktopServiceEnvironment = (input: {
  processEnv: NodeJS.ProcessEnv;
  privateBuild?: boolean;
  releaseBuild?: boolean;
  onWorkPilotPairConflict?: () => void;
  packagedBuild?: boolean;
  isolatedTestProfile?: boolean;
  g8Qualification?: boolean;
  organicMinecraftTest?: boolean;
  signedP1SetupContract?: boolean;
  setupContractExecutableSha256?: string;
  setupContractPackageSha256?: string;
  signedSetupContractPackageVersion?: string | null;
  setupContractPrivateChannelRoot?: string;
  setupContractRunningBuild?: string;
  programOAuthKey?: string | null;
  userDataPath: string;
  serviceOrigin: string;
  providerCredentialBroker: Readonly<{
    origin: string;
    token: string;
    openAiRealtimeAvailable?: boolean;
  }>;
  mcpTransitionBroker: Readonly<{
    origin: string;
    token: string;
  }>;
  friendsPartiesCoordinationBroker: Readonly<{
    origin: string;
    token: string;
  }> | null;
  deviceId: string;
}): NodeJS.ProcessEnv => {
  if (!input.userDataPath.trim()) {
    throw new Error("Electron userData path is required for desktop local state");
  }
  const serviceOrigin = new URL(input.serviceOrigin);
  if (
    serviceOrigin.protocol !== "http:" ||
    serviceOrigin.hostname !== "127.0.0.1" ||
    !serviceOrigin.port ||
    serviceOrigin.username ||
    serviceOrigin.password ||
    serviceOrigin.pathname !== "/" ||
    serviceOrigin.search ||
    serviceOrigin.hash
  ) {
    throw new Error(
      "Desktop service origin must be an exact HTTP 127.0.0.1 origin",
    );
  }
  const providerCredentialBrokerOrigin = new URL(
    input.providerCredentialBroker.origin,
  );
  if (
    providerCredentialBrokerOrigin.protocol !== "http:" ||
    providerCredentialBrokerOrigin.hostname !== "127.0.0.1" ||
    !providerCredentialBrokerOrigin.port ||
    providerCredentialBrokerOrigin.username ||
    providerCredentialBrokerOrigin.password ||
    providerCredentialBrokerOrigin.pathname !== "/" ||
    providerCredentialBrokerOrigin.search ||
    providerCredentialBrokerOrigin.hash
  ) {
    throw new Error(
      "Desktop provider credential broker must be an exact HTTP 127.0.0.1 origin",
    );
  }
  const providerCredentialBrokerToken =
    input.providerCredentialBroker.token.trim();
  if (
    !/^[A-Za-z0-9_-]{43}$/u.test(providerCredentialBrokerToken) ||
    Buffer.from(providerCredentialBrokerToken, "base64url").length !== 32
  ) {
    throw new Error(
      "Desktop provider credential broker token must be exactly 32 base64url bytes",
    );
  }
  const mcpTransitionBrokerOrigin = new URL(input.mcpTransitionBroker.origin);
  if (
    mcpTransitionBrokerOrigin.protocol !== "http:" ||
    mcpTransitionBrokerOrigin.hostname !== "127.0.0.1" ||
    !mcpTransitionBrokerOrigin.port ||
    mcpTransitionBrokerOrigin.username ||
    mcpTransitionBrokerOrigin.password ||
    mcpTransitionBrokerOrigin.pathname !== "/" ||
    mcpTransitionBrokerOrigin.search ||
    mcpTransitionBrokerOrigin.hash
  ) {
    throw new Error(
      "Desktop MCP transition broker must be an exact HTTP 127.0.0.1 origin",
    );
  }
  const mcpTransitionBrokerToken = input.mcpTransitionBroker.token.trim();
  if (
    !/^[A-Za-z0-9_-]{43}$/u.test(mcpTransitionBrokerToken) ||
    Buffer.from(mcpTransitionBrokerToken, "base64url").length !== 32
  ) {
    throw new Error(
      "Desktop MCP transition broker token must be exactly 32 base64url bytes",
    );
  }
  let friendsPartiesCoordinationBrokerOrigin: URL | null = null;
  let friendsPartiesCoordinationBrokerToken: string | null = null;
  if (input.friendsPartiesCoordinationBroker) {
    friendsPartiesCoordinationBrokerOrigin = new URL(
      input.friendsPartiesCoordinationBroker.origin,
    );
    friendsPartiesCoordinationBrokerToken =
      input.friendsPartiesCoordinationBroker.token.trim();
    if (
      friendsPartiesCoordinationBrokerOrigin.protocol !== "http:" ||
      friendsPartiesCoordinationBrokerOrigin.hostname !== "127.0.0.1" ||
      !friendsPartiesCoordinationBrokerOrigin.port ||
      friendsPartiesCoordinationBrokerOrigin.username ||
      friendsPartiesCoordinationBrokerOrigin.password ||
      friendsPartiesCoordinationBrokerOrigin.pathname !== "/" ||
      friendsPartiesCoordinationBrokerOrigin.search ||
      friendsPartiesCoordinationBrokerOrigin.hash ||
      !/^[A-Za-z0-9_-]{43}$/u.test(friendsPartiesCoordinationBrokerToken) ||
      Buffer.from(friendsPartiesCoordinationBrokerToken, "base64url").length !== 32
    ) {
      throw new Error(
        "Desktop Friends & Parties coordination broker is invalid",
      );
    }
  }
  const deviceId = input.deviceId.trim();
  if (!/^desktop_device_[A-Za-z0-9_-]{22}$/u.test(deviceId)) {
    throw new Error("Desktop device identity is invalid");
  }

  const environment: NodeJS.ProcessEnv = {};
  for (const key of INHERITED_DESKTOP_SERVICE_KEYS) {
    const value = input.processEnv[key];
    if (value) environment[key] = value;
  }
  for (const key of INHERITED_DESKTOP_OAUTH_PUBLIC_KEYS) {
    if (key === "HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN") continue;
    const value = input.processEnv[key]?.trim();
    if (value) environment[key] = value;
  }
  const p1ClientId = input.processEnv.HELIX_AUTH0_P1_CLIENT_ID?.trim() ?? "";
  if (/^[A-Za-z0-9_-]{8,256}$/u.test(p1ClientId) &&
      p1ClientId !== environment.HELIX_AGENT_OAUTH_NATIVE_CLIENT_ID) {
    environment.HELIX_AUTH0_P1_CLIENT_ID = p1ClientId;
  }
  if (input.processEnv.CASIMIR_PERSONAL_MCP_P1_ISSUE === "1") {
    environment.CASIMIR_PERSONAL_MCP_P1_ISSUE = "1";
    const keyId = input.processEnv.CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID?.trim();
    const publicKey = input.processEnv.CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64?.trim();
    if (keyId) environment.CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID = keyId;
    if (publicKey) environment.CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64 = publicKey;
  }
  const roomAuthority = resolveDesktopRoomAuthority(
    input.processEnv.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN,
    input.processEnv.HELIX_AGENT_OAUTH_AUDIENCE,
  );
  if (roomAuthority) environment.HELIX_SHARED_LIVE_ROOM_AUTHORITY_ORIGIN = roomAuthority;
  // Offer verified web users the existing opt-in. This grants no room, source,
  // guest hosting, model funding or game permissions.
  if (input.releaseBuild && input.packagedBuild && !input.privateBuild &&
      !input.g8Qualification && roomAuthority === "https://casimirbot.com" &&
      input.processEnv.HELIX_AGENT_OAUTH_AUDIENCE === "https://casimirbot.com/mcp") {
    environment.HELIX_VERIFIED_USER_ROOMS_EXPERIMENT = "1";
  }
  const g8AccessToken = input.processEnv.CASIMIR_G8_REPLIT_ACCESS_TOKEN;
  if (input.g8Qualification && input.privateBuild && input.packagedBuild &&
      input.isolatedTestProfile && roomAuthority === G8_PRIVATE_REPLIT_ORIGIN && g8AccessToken) {
    environment.CASIMIR_G8_REPLIT_ACCESS_TOKEN = g8AccessToken;
  }
  for (const key of INHERITED_DESKTOP_ACCOUNT_POLICY_KEYS) {
    const value = input.processEnv[key]?.trim();
    if (value) environment[key] = value;
  }
  // A numbered private package may opt one known ordinary profile into the
  // room pilot. Keep this test allowlist out of signed public packages; the
  // public path uses its domain-backed account and room authority checks.
  if (input.privateBuild) {
    const bounty = privateWorkPair("bounty", input.userDataPath, input.processEnv);
    const simulator = privateWorkPair("simulator", input.userDataPath, input.processEnv);
    // The local service has one ordered account pair. A conflicting simulator
    // enrollment cannot change an existing bounty's participants or roles.
    const pair = bounty ?? simulator;
    if (pair) {
      environment.CASIMIR_REMOTE_WORK_PILOT_SHOP_PROFILE = pair.shop;
      environment.CASIMIR_REMOTE_WORK_PILOT_OPERATOR_PROFILE = pair.operator;
      if (bounty) environment.CASIMIR_SPIKE_BOUNTY_PILOT = "1";
      if (simulator?.shop === pair.shop && simulator.operator === pair.operator) {
        environment.CASIMIR_REMOTE_WORK_PILOT = "1";
      } else if (simulator) {
        input.onWorkPilotPairConflict?.();
      }
    }
    const roomPilotProfileIds = input.processEnv.HELIX_PRIVATE_ROOMS_PROFILE_IDS?.trim();
    if (roomPilotProfileIds) environment.HELIX_PRIVATE_ROOMS_PROFILE_IDS = roomPilotProfileIds;
    const sourcePilotProfileIds = input.processEnv.HELIX_PRIVATE_ROOM_SOURCE_PROFILE_IDS?.trim();
    if (sourcePilotProfileIds) {
      environment.HELIX_PRIVATE_ROOM_SOURCE_PROFILE_IDS = sourcePilotProfileIds;
    }
    if (input.processEnv.HELIX_VERIFIED_USER_ROOMS_EXPERIMENT === "1") {
      environment.HELIX_VERIFIED_USER_ROOMS_EXPERIMENT = "1";
    }
    // Expose the companion disclosure route in an installed private pilot.
    // This is only feature availability: each utterance still requires the
    // speaker's current opt-in, an owner-selected exact task, and a live
    // pairing. Published packages keep the route closed.
    if (input.packagedBuild) {
      environment.DISCORD_TASK_TRANSCRIPT_SHARING_ENABLED = "1";
    }
  }
  // A bounded, discovery-only profile lets a private package isolate MCP
  // catalog import failures without changing registered tool authority.
  const mcpDiscoveryProfile = input.processEnv.HELIX_MCP_DISCOVERY_PROFILE;
  if (mcpDiscoveryProfile === "civilization" ||
      mcpDiscoveryProfile === "civilization-core") {
    environment.HELIX_MCP_DISCOVERY_PROFILE = mcpDiscoveryProfile;
    if (mcpDiscoveryProfile === "civilization-core") {
      environment.HELIX_MCP_DISCOVERY_SUBSET_FILE = path.join(
        input.userDataPath, "state", "mcp-catalog-subset.txt",
      );
    }
  }
  // This opt-in permits the existing developer runtime-policy route only.
  // Native artifact custody and current account admission remain separate.
  // The artifact directory and arbitrary private-runtime settings never cross.
  if (input.processEnv.HELIX_PRIVATE_ENVIRONMENT_HOME === "1" &&
      input.processEnv.HELIX_PRIVATE_CLOCK_RUNTIME === "1") {
    environment.HELIX_PRIVATE_CLOCK_RUNTIME = "1";
  }

  const userDataRoot = path.resolve(input.userDataPath);
  if (input.privateBuild && input.packagedBuild && input.isolatedTestProfile && input.organicMinecraftTest) {
    environment.CASIMIR_ORGANIC_MINECRAFT_TEST_DIR = path.join(userDataRoot, "organic-minecraft-test");
  }
  // Keep service diagnostics in the writable profile. Writing beneath the
  // packaged runtime mutates the release tree after its manifest is sealed.
  environment.VOICE_LANE_CRASH_BREADCRUMB_DIR = path.join(
    userDataRoot,
    "logs",
    "diagnostics",
  );
  environment.TRAINING_TRACE_AUDIT_PATH = path.join(
    userDataRoot,
    "state",
    "training-trace.jsonl",
  );
  environment.HELIX_LOCAL_DB_PATH = path.join(
    userDataRoot,
    DESKTOP_LOCAL_DATABASE_RELATIVE_PATH,
  );
  if (input.privateBuild && input.processEnv.HELIX_FRIENDS_DISCOVER_LOCAL_PREVIEW === "1") {
    environment.HELIX_FRIENDS_DISCOVER_LOCAL_PREVIEW = "1";
  }
  if (input.privateBuild && input.isolatedTestProfile) {
    // Derived only from the native host's profile decision.
    environment.HELIX_FRIENDS_SOLAR_INBOX_ISOLATED_PROFILE = "1";
  }
  // Workflow metadata only. The service opens this journal only when the
  // packaged host explicitly admits a setup contract.
  environment.CASIMIR_SETUP_CONTRACT_JOURNAL_PATH = path.join(
    userDataRoot, "state", "setup-contract-requests.json",
  );
  const privateContract = input.privateBuild === true &&
    input.packagedBuild === true &&
    input.processEnv.CASIMIR_PRIVATE_SETUP_CONTRACT === "1";
  const signedPersonalContract = input.signedP1SetupContract === true &&
    input.privateBuild !== true && isSignedP1SetupContractEnabled({
      releaseBuild: true, packagedBuild: input.packagedBuild === true,
      environment: input.processEnv,
    });
  if (privateContract || signedPersonalContract) {
    if (!/^[a-f0-9]{64}$/u.test(input.setupContractExecutableSha256 ?? "") ||
        !/^[a-f0-9]{64}$/u.test(input.setupContractPackageSha256 ?? "")) {
      throw new Error("Setup contract requires native executable and package SHA-256");
    }
    environment.CASIMIR_SETUP_CONTRACT_ENABLED = "1";
    // Exposure is not authority: each later task still needs an approved
    // parent contract, a bounded slot, and its own finite pairing invitation.
    if (signedPersonalContract ||
        input.processEnv.CASIMIR_SETUP_CONTRACT_FUTURE_TASK_JOIN === "1") {
      environment.CASIMIR_SETUP_CONTRACT_FUTURE_TASK_JOIN = "1";
    }
    if (privateContract) environment.CASIMIR_PRIVATE_SETUP_CONTRACT = "1";
    environment.CASIMIR_SETUP_CONTRACT_EXECUTABLE_SHA256 =
      input.setupContractExecutableSha256;
    environment.CASIMIR_SETUP_CONTRACT_PACKAGE_SHA256 =
      input.setupContractPackageSha256;
    if (signedPersonalContract && input.signedSetupContractPackageVersion &&
        /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u
          .test(input.signedSetupContractPackageVersion)) {
      environment.CASIMIR_SETUP_CONTRACT_SIGNED_PACKAGE_VERSION =
        input.signedSetupContractPackageVersion;
    }
    if (privateContract && input.setupContractPrivateChannelRoot &&
        input.setupContractRunningBuild) {
      environment.CASIMIR_SETUP_CONTRACT_PRIVATE_CHANNEL_ROOT =
        input.setupContractPrivateChannelRoot;
      environment.CASIMIR_SETUP_CONTRACT_RUNNING_BUILD =
        input.setupContractRunningBuild;
    }
    if (!input.programOAuthKey || !/^[A-Za-z0-9_-]{43}$/u.test(input.programOAuthKey) ||
        Buffer.from(input.programOAuthKey, "base64url").length !== 32)
      throw new Error("Setup contract requires a protected program OAuth key");
    environment.CASIMIR_PROGRAM_OAUTH_ENCRYPTION_KEY = input.programOAuthKey;
    environment.CASIMIR_PROGRAM_OAUTH_GRANT_PATH = path.join(
      userDataRoot, "security", "program-oauth-grant.bin");
  }
  // Capability presentation only. The task OAuth grant and personal source
  // grant are still independently checked for every read. Never inherit the
  // domain's task/feed execution flags into an embedded desktop service.
  if (input.processEnv.CASIMIR_DISCORD_AGENT_TASK_CLIENT_ENABLED === "1" &&
      environment.CASIMIR_PROGRAM_OAUTH_ENCRYPTION_KEY &&
      environment.HELIX_AGENT_OAUTH_AUDIENCE === "https://casimirbot.com/mcp" &&
      environment.HELIX_AGENT_OAUTH_ISSUER?.startsWith("https://")) {
    environment.CASIMIR_DISCORD_AGENT_TASK_CLIENT_ENABLED = "1";
  }
  environment.HELIX_LOCAL_PG_MEM_PERSIST = "1";
  // Environment telemetry can mutate the local store several times per
  // second. Awaiting a complete atomic pg-mem snapshot on every request makes
  // connector responses proportional to the entire durable profile and can
  // starve on-demand probes. Use the existing bounded deferred writer for the
  // packaged service; it coalesces mutations, flushes at graceful shutdown,
  // and still caps the unflushed window independently of idle traffic.
  environment.HELIX_LOCAL_PG_MEM_WRITE_MODE = "deferred";
  environment.HELIX_LOCAL_VOICE_CHECKPOINTS = "1";
  environment.HELIX_LOCAL_PG_MEM_IDLE_FLUSH_MS = "2500";
  environment.HELIX_LOCAL_PG_MEM_MAX_FLUSH_MS = "15000";
  environment.HELIX_PROVIDER_CREDENTIAL_BROKER_ORIGIN =
    providerCredentialBrokerOrigin.origin;
  environment.HELIX_PROVIDER_CREDENTIAL_BROKER_TOKEN =
    providerCredentialBrokerToken;
  if (input.providerCredentialBroker.openAiRealtimeAvailable === true) {
    // The native endpoint still rechecks the active owner and saved profile
    // for each finite, no-tools action-choice request.
    environment.HELIX_NATIVE_OPENAI_RESPONSES_ACTION_BROKER_ENABLED = "1";
  }
  if (input.providerCredentialBroker.openAiRealtimeAvailable === true) {
    environment.HELIX_NATIVE_OPENAI_REALTIME_BROKER_ENABLED = "1";
    environment.HELIX_REALTIME_SESSION_DESCRIPTOR_ENABLED = "1";
    environment.HELIX_REALTIME_SESSION_ADAPTER_ENABLED = "1";
    environment.HELIX_REALTIME_SESSION_LIVE_TRANSPORT_ENABLED = "1";
    environment.HELIX_REALTIME_SESSION_OPENAI_CONTRACT_ENABLED = "1";
  }
  environment.HELIX_DESKTOP_MCP_TRANSITION_BROKER_ORIGIN =
    mcpTransitionBrokerOrigin.origin;
  environment.HELIX_DESKTOP_MCP_TRANSITION_BROKER_TOKEN =
    mcpTransitionBrokerToken;
  environment.HELIX_FRIENDS_PARTIES_COORDINATION_REQUIRED = "1";
  if (
    friendsPartiesCoordinationBrokerOrigin &&
    friendsPartiesCoordinationBrokerToken
  ) {
    environment.HELIX_FRIENDS_PARTIES_COORDINATION_BROKER_ORIGIN =
      friendsPartiesCoordinationBrokerOrigin.origin;
    environment.HELIX_FRIENDS_PARTIES_COORDINATION_BROKER_TOKEN =
      friendsPartiesCoordinationBrokerToken;
  }
  environment.HELIX_DESKTOP_DEVICE_ID = deviceId;
  // The service receives only the native-owned profile registry location.
  // Individual run directories are selected by the signed-in profile through
  // the native picker and are never accepted from an MCP request.
  environment.HELIX_DESKTOP_MINECRAFT_PROFILE_STORE = path.join(
    userDataRoot,
    DESKTOP_LOCAL_MINECRAFT_PROFILES_RELATIVE_PATH,
  );
  environment.HELIX_DESKTOP_MINECRAFT_INTEGRATED_WORLD_STORE = path.join(
    userDataRoot,
    DESKTOP_LOCAL_MINECRAFT_INTEGRATED_WORLDS_RELATIVE_PATH,
  );
  // A private launcher can direct large attended world backups to a separate
  // local disk. MCP callers never choose this path. Public installs default to
  // the native profile's private data directory.
  environment.HELIX_MINECRAFT_SHELTER_BACKUP_ROOT =
    process.env.HELIX_MINECRAFT_SHELTER_BACKUP_ROOT &&
    path.isAbsolute(process.env.HELIX_MINECRAFT_SHELTER_BACKUP_ROOT)
      ? process.env.HELIX_MINECRAFT_SHELTER_BACKUP_ROOT
      : path.join(userDataRoot, "minecraft-shelter-backups");
  // The private desktop MCP publishes discovery at its per-launch loopback
  // origin. OpenAI Secure MCP Tunnel performs that discovery locally and
  // rewrites resource URLs to the public tunnel endpoint. Never inherit the
  // website origin here: it can be stale and would bypass the private route.
  environment.CASIMIR_PUBLIC_BASE_URL = serviceOrigin.origin;
  return environment;
};
