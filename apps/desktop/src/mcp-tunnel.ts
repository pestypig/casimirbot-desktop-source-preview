import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import {
  closeSync,
  existsSync,
  fstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER,
  DESKTOP_MCP_TUNNEL_STATE_SCHEMA_VERSION,
  type DesktopMcpTunnelFailureCode,
  type DesktopMcpTunnelRecoveryState,
  type DesktopMcpTunnelScope,
  type DesktopMcpTunnelState,
  type DesktopMcpTunnelStatus,
} from "../../../shared/desktop-mcp-tunnel";

const LEGACY_VAULT_SCHEMA_VERSION = "casimir_desktop_mcp_tunnel_credentials/1";
const VAULT_SCHEMA_VERSION = "casimir_desktop_mcp_tunnel_credentials/2";
const DESKTOP_SESSION_ENV = "CASIMIR_TUNNEL_DESKTOP_SESSION_SECRET";
const DESKTOP_SESSION_HEADER = "X-Casimir-Desktop-Session";
const ACCOUNT_SESSION_ENV = "CASIMIR_TUNNEL_ACCOUNT_SESSION_ID";
const HEALTH_URL_WAIT_MS = 20_000;
const READY_WAIT_MS = 45_000;
const HEALTH_POLL_MS = 500;
const HEALTH_MONITOR_MS = 5_000;
const CONTROL_PLANE_LOG_TAIL_BYTES = 32_768;
const CONTROL_PLANE_INVALIDATION_THRESHOLD = 3;
const READ_ONLY_TUNNEL_SCOPE =
  "local_supervisor_coordination_and_device_check" as const;

const exactHttpsIssuer = (raw: string | undefined): URL | null => {
  const candidate = raw?.trim();
  if (!candidate) return null;
  try {
    const issuer = new URL(candidate);
    const hostname = issuer.hostname.toLowerCase().replace(/\.$/u, "");
    if (
      issuer.protocol !== "https:" ||
      issuer.username ||
      issuer.password ||
      issuer.search ||
      issuer.hash ||
      !hostname.includes(".") ||
      hostname === "localhost" ||
      isIP(hostname) !== 0 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(
        hostname,
      )
    ) {
      return null;
    }
    return issuer;
  } catch {
    return null;
  }
};

const authorizationServerMetadataUrl = (issuer: URL): string => {
  const issuerPath = issuer.pathname === "/"
    ? ""
    : issuer.pathname.replace(/\/$/u, "");
  const metadata = new URL(issuer.origin);
  metadata.pathname = `/.well-known/oauth-authorization-server${issuerPath}`;
  return metadata.toString();
};

const authorizationServerRegistrationUrl = (issuer: URL): string => {
  const registration = new URL(issuer.origin);
  registration.pathname = "/oidc/register";
  return registration.toString();
};

export type McpTunnelCredentials = Readonly<{
  tunnelId: string;
  runtimeApiKey: string;
}>;

export type SecureStoragePort = Readonly<{
  isEncryptionAvailable: () => boolean;
  encryptString: (value: string) => Buffer;
  decryptString: (value: Buffer) => string;
}>;

type ControllerOptions = Readonly<{
  binaryPath: string;
  expectedBinarySha256: string;
  expectedBinaryContentSha256?: string;
  expectedBinaryLength?: number;
  binaryVersion: string;
  userDataPath: string;
  runtimeOrigin: string;
  desktopSessionSecret: string;
  storage: SecureStoragePort;
  resolveAccountForSession: (accountSessionId: string) => Promise<Readonly<{
    profileId: string;
    accountType: "developer" | "user";
  }>>;
  stableMcpRoute?: boolean;
  routeScope?: (scope: DesktopMcpTunnelScope) => Promise<void> | void;
  publishState?: (state: DesktopMcpTunnelState) => void;
  onUnexpectedExit?: (event: Readonly<{
    accountSessionId: string;
    previousScope: DesktopMcpTunnelScope;
    reason: "process_exit" | "health_failed" | "account_unavailable";
  }>) => void;
}>;

const INITIAL_RECOVERY_STATE: DesktopMcpTunnelRecoveryState = Object.freeze({
  phase: "idle",
  attemptCount: 0,
  maxAttempts: 3,
  nextAttemptAt: null,
  lastReason: null,
  automaticScope: READ_ONLY_TUNNEL_SCOPE,
  manualInterventionRequired: false,
});

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

const sha256File = (filePath: string): string =>
  createHash("sha256").update(readFileSync(filePath)).digest("hex");

/** Hash executable bytes while excluding only the fields Authenticode changes. */
export function signedPeExecutableContentSha256(
  bytes: Buffer, unsignedLength: number,
): string | null {
  if (!Number.isSafeInteger(unsignedLength) || unsignedLength < 0x40 ||
      unsignedLength > bytes.length || bytes.toString("ascii", 0, 2) !== "MZ") return null;
  const peOffset = bytes.readUInt32LE(0x3c);
  if (peOffset + 26 > unsignedLength ||
      bytes.toString("ascii", peOffset, peOffset + 4) !== "PE\0\0") return null;
  const optionalOffset = peOffset + 24;
  const optionalSize = bytes.readUInt16LE(peOffset + 20);
  const magic = bytes.readUInt16LE(optionalOffset);
  const directoryOffset = magic === 0x10b ? optionalOffset + 96
    : magic === 0x20b ? optionalOffset + 112 : -1;
  const securityOffset = directoryOffset + 8 * 4;
  const checksumOffset = optionalOffset + 64;
  if (directoryOffset < 0 || optionalSize < securityOffset + 8 - optionalOffset ||
      securityOffset + 8 > unsignedLength || checksumOffset + 4 > unsignedLength) return null;
  const directoryCountOffset = magic === 0x10b ? optionalOffset + 92 : optionalOffset + 108;
  if (bytes.readUInt32LE(directoryCountOffset) < 5) return null;
  const certificateOffset = bytes.readUInt32LE(securityOffset);
  const certificateSize = bytes.readUInt32LE(securityOffset + 4);
  if (certificateOffset === 0 || certificateSize === 0) return null;
  if (certificateOffset % 8 !== 0 || certificateSize < 8 ||
      certificateOffset < unsignedLength || certificateOffset - unsignedLength > 7 ||
      certificateOffset + certificateSize !== bytes.length ||
      bytes.subarray(unsignedLength, certificateOffset).some((byte) => byte !== 0)) return null;
  const hash = createHash("sha256");
  hash.update(bytes.subarray(0, checksumOffset));
  hash.update(bytes.subarray(checksumOffset + 4, securityOffset));
  hash.update(bytes.subarray(securityOffset + 8, unsignedLength));
  return hash.digest("hex");
}

// The pinned tunnel-client writes one JSON event per line. Inspect only the
// current run's bounded tail and only the fields needed for this failure. Never
// project raw log text, errors, request IDs, tunnel IDs, or credential material.
export function hasRepeatedControlPlaneTokenInvalidation(logPath: string): boolean {
  let handle: number | null = null;
  try {
    handle = openSync(logPath, "r");
    const file = fstatSync(handle);
    if (!file.isFile()) return false;
    const size = file.size;
    const length = Math.min(size, CONTROL_PLANE_LOG_TAIL_BYTES);
    if (length === 0) return false;
    const buffer = Buffer.alloc(length);
    const bytesRead = readSync(handle, buffer, 0, length, size - length);
    let tail = buffer.toString("utf8", 0, bytesRead);
    if (size > length) tail = tail.slice(tail.indexOf("\n") + 1);
    const lines = tail.split(/\r?\n/u);
    if (lines.at(-1) !== "") lines.pop(); // Ignore an event still being written.
    let consecutiveInvalidations = 0;
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      let event: unknown;
      try {
        event = JSON.parse(lines[index] ?? "");
      } catch {
        continue;
      }
      if (!event || typeof event !== "object" || Array.isArray(event)) continue;
      const fields = event as Record<string, unknown>;
      if (fields.component !== "controlplane" || typeof fields.status_code !== "number") continue;
      if (fields.status_code !== 401 || fields.error_code !== "token_invalidated") return false;
      consecutiveInvalidations += 1;
      if (consecutiveInvalidations >= CONTROL_PLANE_INVALIDATION_THRESHOLD) return true;
    }
  } catch {
    // Missing/unreadable diagnostics cannot prove remote authentication failure.
  } finally {
    if (handle !== null) closeSync(handle);
  }
  return false;
}

export function projectMcpTunnelProbeState(input: {
  healthy: boolean;
  localReady: boolean;
  controlPlaneAuthInvalidated: boolean;
}): Pick<DesktopMcpTunnelState, "status" | "healthy" | "ready" | "failureCode"> {
  const invalidated = input.healthy && input.localReady && input.controlPlaneAuthInvalidated;
  const ready = input.healthy && input.localReady && !invalidated;
  return {
    status: ready ? "ready" : "degraded",
    healthy: input.healthy,
    ready,
    failureCode: invalidated ? "control_plane_auth_invalidated"
      : input.healthy ? null : "health_failed",
  };
}

const validTunnelId = (value: string): boolean =>
  /^tunnel_[a-f0-9]{32}$/iu.test(value);

const validRuntimeApiKey = (value: string): boolean =>
  /^sk-[A-Za-z0-9_.-]{16,508}$/u.test(value) && !/\s/u.test(value);

export function parseMcpTunnelCredentials(value: unknown): McpTunnelCredentials {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Tunnel credentials are invalid");
  }
  const record = value as Record<string, unknown>;
  if (
    Object.keys(record).length !== 2 ||
    typeof record.tunnelId !== "string" ||
    typeof record.runtimeApiKey !== "string"
  ) {
    throw new Error("Tunnel credentials are invalid");
  }
  const tunnelId = record.tunnelId.trim();
  const runtimeApiKey = record.runtimeApiKey.trim();
  if (!validTunnelId(tunnelId) || !validRuntimeApiKey(runtimeApiKey)) {
    throw new Error("Use a valid tunnel ID and a restricted runtime API key");
  }
  return Object.freeze({ tunnelId, runtimeApiKey });
}

export function buildMcpTunnelEnvironment(input: {
  processEnv: NodeJS.ProcessEnv;
  credentials: McpTunnelCredentials;
  runtimeOrigin: string;
  desktopSessionSecret: string;
  accountSessionId: string;
  healthUrlFile: string;
  scope?: DesktopMcpTunnelScope;
  stableMcpRoute?: boolean;
}): NodeJS.ProcessEnv {
  const inheritedKeys = [
    "SystemRoot",
    "WINDIR",
    "TEMP",
    "TMP",
    "USERPROFILE",
    "APPDATA",
    "LOCALAPPDATA",
    "PROGRAMDATA",
  ] as const;
  const env: NodeJS.ProcessEnv = {};
  for (const key of inheritedKeys) {
    const value = input.processEnv[key];
    if (typeof value === "string" && value.length > 0) env[key] = value;
  }
  const scope = input.scope ?? READ_ONLY_TUNNEL_SCOPE;
  const mcpUrl = new URL(
    input.stableMcpRoute
      ? "/mcp"
      : scope === "full_helix_agent"
      ? "/mcp"
      : "/mcp/local-supervisor-coordination",
    input.runtimeOrigin,
  ).toString();
  const protectedHeader = `${DESKTOP_SESSION_HEADER}: env:${DESKTOP_SESSION_ENV}`;
  const accountSessionHeader =
    `${DESKTOP_MCP_TUNNEL_ACCOUNT_SESSION_HEADER}: env:${ACCOUNT_SESSION_ENV}`;
  // tunnel-client parses repeatable header values from the environment as a
  // comma-separated list (`Key: Value, Key2: Value2`). A semicolon is part of
  // one header value and would prevent the account-session header from being
  // emitted at all.
  const mcpHeaders = `${protectedHeader}, ${accountSessionHeader}`;
  const oauthIssuer = exactHttpsIssuer(
    input.processEnv.HELIX_AGENT_OAUTH_ISSUER,
  );
  return {
    ...env,
    CONTROL_PLANE_TUNNEL_ID: input.credentials.tunnelId,
    CONTROL_PLANE_API_KEY: input.credentials.runtimeApiKey,
    MCP_SERVER_URL: mcpUrl,
    MCP_EXTRA_HEADERS: mcpHeaders,
    MCP_DISCOVERY_EXTRA_HEADERS: mcpHeaders,
    MCP_STARTUP_WAIT_TIMEOUT: "10s",
    MCP_MAX_CONCURRENT_REQUESTS: "4",
    ...(oauthIssuer
      ? {
          HARPOON_TARGETS:
            `label=oauth-auth-server-metadata-0,url=${authorizationServerMetadataUrl(oauthIssuer)},desc=OAuth authorization server metadata;` +
            `label=oauth-registration-endpoint-0,url=${authorizationServerRegistrationUrl(oauthIssuer)},desc=OAuth dynamic client registration`,
          // The supervised MCP server is intentionally loopback-only and uses
          // HTTP inside the same workstation. Permit OAuth discovery to
          // register only those loopback PRMD/resource URLs; private/LAN host
          // registration remains disabled and the public auth target is HTTPS.
          HARPOON_ALLOW_PLAINTEXT_HTTP: "true",
          HARPOON_HOSTS_INCLUDE_LOOPBACK: "true",
        }
      : {}),
    HEALTH_LISTEN_ADDR: "127.0.0.1:0",
    HEALTH_URL_FILE: input.healthUrlFile,
    OPEN_WEB_UI: "false",
    ALLOW_REMOTE_UI: "false",
    LOG_LEVEL: "info",
    LOG_FORMAT: "json",
    // Keep tunnel-client diagnostics local to the supervised desktop run. The
    // child otherwise has fully ignored stdio, which collapses every launch
    // failure into an unactionable `process_exit` state.
    LOG_FILE: `${input.healthUrlFile}.log`,
    NO_PROXY: "127.0.0.1,localhost,::1",
    [DESKTOP_SESSION_ENV]: input.desktopSessionSecret,
    [ACCOUNT_SESSION_ENV]: input.accountSessionId,
  };
}

const safeLoopbackAdminBase = (raw: string): URL | null => {
  try {
    const url = new URL(raw.trim());
    if (
      url.protocol !== "http:" ||
      (url.hostname !== "127.0.0.1" && url.hostname !== "[::1]") ||
      !url.port ||
      (url.pathname !== "/" && url.pathname !== "") ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    ) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
};

export class DesktopMcpTunnelController {
  private child: ChildProcess | null = null;
  private healthBase: URL | null = null;
  private controlPlaneLogPath: string | null = null;
  private healthTimer: NodeJS.Timeout | null = null;
  private stopping = false;
  private starting = false;
  private startingAccountSessionId: string | null = null;
  private startCancellation = 0;
  private clearingCredentials = false;
  private accountValidationInFlight = false;
  private activeScope: DesktopMcpTunnelScope = READ_ONLY_TUNNEL_SCOPE;
  private activeAccountSessionId: string | null = null;
  private unexpectedExitReason: "process_exit" | "health_failed" = "process_exit";
  private consecutiveHealthFailures = 0;
  private state: DesktopMcpTunnelState;
  private stateProfileId: string | null = null;
  private readonly vaultPath: string;
  private readonly runRoot: string;

  constructor(private readonly options: ControllerOptions) {
    this.vaultPath = path.join(
      options.userDataPath,
      "mcp-tunnel",
      "credentials.dpapi",
    );
    this.runRoot = path.join(options.userDataPath, "mcp-tunnel", "run");
    this.state = this.initialState();
  }

  private initialState(): DesktopMcpTunnelState {
    const vaultAvailable = this.options.storage.isEncryptionAvailable();
    let failureCode: DesktopMcpTunnelFailureCode | null = null;
    let binaryVersion: string | null = null;
    if (!existsSync(this.options.binaryPath)) {
      failureCode = "binary_missing";
    } else {
      try {
        const exactMatch = sha256File(this.options.binaryPath) === this.options.expectedBinarySha256;
        const signedContentMatch = !exactMatch &&
          this.options.expectedBinaryContentSha256 !== undefined &&
          this.options.expectedBinaryLength !== undefined &&
          signedPeExecutableContentSha256(
            readFileSync(this.options.binaryPath), this.options.expectedBinaryLength,
          ) === this.options.expectedBinaryContentSha256;
        if (!exactMatch && !signedContentMatch) {
          failureCode = "binary_invalid";
        } else {
          binaryVersion = this.options.binaryVersion;
        }
      } catch {
        failureCode = "binary_invalid";
      }
    }
    if (!failureCode && !vaultAvailable) failureCode = "vault_unavailable";
    let configured = false;
    if (!failureCode && existsSync(this.vaultPath)) {
      try {
        this.stateProfileId = this.readCredentials(this.vaultPath).ownerProfileId;
        configured = true;
      } catch {
        failureCode = "vault_corrupt";
      }
    }
    return this.makeState({
      status: failureCode ? "blocked" : configured ? "stopped" : "unconfigured",
      configured,
      vaultAvailable,
      binaryVersion,
      failureCode,
    });
  }

  private makeState(input: {
    status: DesktopMcpTunnelStatus;
    configured: boolean;
    vaultAvailable: boolean;
    binaryVersion: string | null;
    failureCode: DesktopMcpTunnelFailureCode | null;
    processRunning?: boolean;
    healthy?: boolean;
    ready?: boolean;
    adminUiAvailable?: boolean;
  }): DesktopMcpTunnelState {
    return Object.freeze({
      schemaVersion: DESKTOP_MCP_TUNNEL_STATE_SCHEMA_VERSION,
      transport: "openai_secure_mcp_tunnel",
      access: "developer_private",
      scope: this.activeScope,
      status: input.status,
      configured: input.configured,
      vaultAvailable: input.vaultAvailable,
      binaryVersion: input.binaryVersion,
      processRunning: input.processRunning ?? false,
      healthy: input.healthy ?? false,
      ready: input.ready ?? false,
      adminUiAvailable: input.adminUiAvailable ?? false,
      failureCode: input.failureCode,
      recovery: INITIAL_RECOVERY_STATE,
    });
  }

  private setState(update: Partial<DesktopMcpTunnelState>): DesktopMcpTunnelState {
    this.state = Object.freeze({ ...this.state, ...update });
    this.options.publishState?.(this.state);
    return this.state;
  }

  getState(): DesktopMcpTunnelState {
    return this.state;
  }

  getStateForAccount(account: Readonly<{
    profileId: string;
    accountType: "developer" | "user";
  }> | null): DesktopMcpTunnelState {
    const hostFailure = this.state.failureCode === "binary_missing" ||
      this.state.failureCode === "binary_invalid" ||
      this.state.failureCode === "vault_unavailable"
      ? this.state.failureCode : null;
    const unconfigured = Object.freeze({ ...this.state,
      status: hostFailure ? "blocked" : "unconfigured", configured: false,
      scope: READ_ONLY_TUNNEL_SCOPE, processRunning: false, healthy: false,
      ready: false, adminUiAvailable: false, failureCode: hostFailure,
      recovery: INITIAL_RECOVERY_STATE });
    if (!account) return unconfigured;
    const scopedPath = this.profileVaultPath(account.profileId);
    if (!existsSync(scopedPath) && !existsSync(this.vaultPath)) return unconfigured;
    try {
      this.readCredentialsForAccount(account);
    } catch (error) {
      if (error instanceof Error &&
          (error.message === "Tunnel credentials belong to a different account profile" ||
           error.message === "Tunnel credentials were cleared for this account profile")) {
        return unconfigured;
      }
      if (hostFailure) return unconfigured;
      return Object.freeze({ ...unconfigured, status: "blocked",
        failureCode: "vault_corrupt" });
    }
    if (hostFailure) return Object.freeze({ ...unconfigured, configured: true });
    if (this.state.configured &&
        (this.stateProfileId === account.profileId ||
          (this.stateProfileId === null && account.accountType === "developer" &&
            !existsSync(scopedPath)))) {
      return this.state;
    }
    return Object.freeze({ ...unconfigured, status: "stopped", configured: true });
  }

  isBoundToAccountSession(accountSessionId: string): boolean {
    return this.child !== null && this.activeAccountSessionId === accountSessionId;
  }

  async revalidateActiveAccount(currentAccount?: Readonly<{
    sessionId: string;
    profileId: string;
    accountType: "developer" | "user";
  }> | null): Promise<boolean> {
    const child = this.child;
    const accountSessionId = this.activeAccountSessionId;
    if (!child || !accountSessionId || this.stopping) return false;
    let account: Readonly<{
      sessionId?: string;
      profileId: string;
      accountType: "developer" | "user";
    }> | null = null;
    try {
      account = currentAccount === undefined
        ? await this.options.resolveAccountForSession(accountSessionId)
        : currentAccount;
    } catch {
      // A transient account-store read cannot retain the old Full Harness
      // scope. Stop first, then allow only bounded same-session read-only
      // recovery through the existing supervisor.
    }
    const accountUnavailable = account === null;
    let admitted = false;
    try {
      const vault = account === null ? null : this.readCredentialsForAccount(account);
      admitted = account !== null && vault !== null &&
        (!("sessionId" in account) || account.sessionId === accountSessionId) &&
        (vault.ownerProfileId === account.profileId ||
          (vault.ownerProfileId === null && account.accountType === "developer")) &&
        (this.activeScope !== "full_helix_agent" || account.accountType === "developer");
    } catch {
      admitted = false;
    }
    if (this.child !== child || this.activeAccountSessionId !== accountSessionId ||
        this.stopping) return false;
    if (!admitted) {
      const previousScope = this.activeScope;
      await this.stop();
      if (accountUnavailable) {
        this.options.onUnexpectedExit?.({
          accountSessionId,
          previousScope,
          reason: "account_unavailable",
        });
      }
      return false;
    }
    return true;
  }

  supportsStableScopeRouting(): boolean {
    return this.options.stableMcpRoute === true && Boolean(this.options.routeScope);
  }

  setRecoveryState(recovery: DesktopMcpTunnelRecoveryState): DesktopMcpTunnelState {
    return this.setState({ recovery: Object.freeze({ ...recovery }) });
  }

  private profileVaultPath(profileId: string): string {
    if (!profileId || profileId.length > 320) {
      throw new Error("Tunnel credential owner is invalid");
    }
    const digest = createHash("sha256").update(profileId).digest("hex");
    return path.join(this.options.userDataPath, "mcp-tunnel", "profiles", `${digest}.dpapi`);
  }

  private readCredentials(vaultPath: string): Readonly<{
    credentials: McpTunnelCredentials;
    ownerProfileId: string | null;
  }> {
    const encrypted = readFileSync(vaultPath);
    const raw = this.options.storage.decryptString(encrypted);
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed.schemaVersion !== VAULT_SCHEMA_VERSION &&
        parsed.schemaVersion !== LEGACY_VAULT_SCHEMA_VERSION) {
      throw new Error("Unsupported tunnel credential vault");
    }
    const ownerProfileId = parsed.schemaVersion === VAULT_SCHEMA_VERSION
      ? parsed.ownerProfileId
      : null;
    if (parsed.schemaVersion === VAULT_SCHEMA_VERSION &&
        (typeof ownerProfileId !== "string" || !ownerProfileId ||
          ownerProfileId.length > 320)) {
      throw new Error("Tunnel credential owner is invalid");
    }
    return Object.freeze({ credentials: parseMcpTunnelCredentials({
      tunnelId: parsed.tunnelId,
      runtimeApiKey: parsed.runtimeApiKey,
    }), ownerProfileId: ownerProfileId as string | null });
  }

  private readCredentialsForAccount(account: Readonly<{
    profileId: string;
    accountType: "developer" | "user";
  }>): ReturnType<DesktopMcpTunnelController["readCredentials"]> {
    const scopedPath = this.profileVaultPath(account.profileId);
    if (!existsSync(scopedPath) && existsSync(`${scopedPath}.cleared`)) {
      throw new Error("Tunnel credentials were cleared for this account profile");
    }
    const vaultPath = existsSync(scopedPath) ? scopedPath : this.vaultPath;
    const vault = this.readCredentials(vaultPath);
    if (vault.ownerProfileId !== account.profileId &&
        !(vaultPath === this.vaultPath && vault.ownerProfileId === null &&
          account.accountType === "developer")) {
      throw new Error("Tunnel credentials belong to a different account profile");
    }
    return vault;
  }

  configure(value: unknown, ownerProfileId: string): DesktopMcpTunnelState {
    if (this.clearingCredentials) throw new Error("Tunnel credentials are being cleared");
    if (this.starting) throw new Error("Tunnel start is in progress");
    if (!this.options.storage.isEncryptionAvailable()) {
      return this.setState({ status: "blocked", failureCode: "vault_unavailable" });
    }
    if (this.child) throw new Error("Stop the tunnel before replacing credentials");
    if (!ownerProfileId || ownerProfileId.length > 320) {
      throw new Error("Tunnel credential owner is invalid");
    }
    const scopedPath = this.profileVaultPath(ownerProfileId);
    if (existsSync(scopedPath) &&
        this.readCredentials(scopedPath).ownerProfileId !== ownerProfileId) {
      throw new Error("Tunnel credential owner is invalid");
    }
    let credentials: McpTunnelCredentials;
    try {
      credentials = parseMcpTunnelCredentials(value);
    } catch (error) {
      this.setState({ status: "blocked", failureCode: "credentials_invalid" });
      throw error;
    }
    mkdirSync(path.dirname(scopedPath), { recursive: true });
    const encrypted = this.options.storage.encryptString(
      JSON.stringify({ schemaVersion: VAULT_SCHEMA_VERSION, ownerProfileId, ...credentials }),
    );
    const temporary = `${scopedPath}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`;
    writeFileSync(temporary, encrypted, { mode: 0o600 });
    renameSync(temporary, scopedPath);
    this.stateProfileId = ownerProfileId;
    return this.setState({
      status: "stopped",
      configured: true,
      failureCode: null,
    });
  }

  async clearForAccountSession(accountSessionId: string): Promise<DesktopMcpTunnelState> {
    if (this.clearingCredentials) throw new Error("Tunnel credentials are being cleared");
    if (this.starting) throw new Error("Tunnel start is in progress");
    const account = await this.options.resolveAccountForSession(accountSessionId);
    if (this.child && this.activeAccountSessionId !== accountSessionId) {
      throw new Error("Tunnel account session changed before credential removal");
    }
    const scopedPath = this.profileVaultPath(account.profileId);
    const hasScopedVault = existsSync(scopedPath);
    const wasCleared = existsSync(`${scopedPath}.cleared`);
    if (hasScopedVault &&
        this.readCredentials(scopedPath).ownerProfileId !== account.profileId) {
      throw new Error("Tunnel credential owner is invalid");
    }
    const legacyOwned = !hasScopedVault && !wasCleared && existsSync(this.vaultPath) && (() => {
      const ownerProfileId = this.readCredentials(this.vaultPath).ownerProfileId;
      return ownerProfileId === account.profileId ||
        (ownerProfileId === null && account.accountType === "developer");
    })();
    if (!hasScopedVault && !wasCleared && existsSync(this.vaultPath) && !legacyOwned) {
      throw new Error("Tunnel credentials belong to a different account profile");
    }
    if (this.clearingCredentials) throw new Error("Tunnel credentials are being cleared");
    this.clearingCredentials = true;
    try {
      if (this.child || this.stateProfileId === account.profileId ||
          (this.stateProfileId === null && legacyOwned)) await this.stop();
      const current = await this.options.resolveAccountForSession(accountSessionId);
      if (current.profileId !== account.profileId) {
        throw new Error("Tunnel account session changed before credential removal");
      }
      // Persist denial of legacy fallback before removing this profile's vault.
      // A crash/reopen or repeated Clear must not revive an older credential,
      // nor remove a legacy vault another developer profile may still own.
      mkdirSync(path.dirname(scopedPath), { recursive: true });
      writeFileSync(`${scopedPath}.cleared`, "cleared\n", { mode: 0o600 });
      if (hasScopedVault) {
        if (existsSync(scopedPath) &&
            this.readCredentials(scopedPath).ownerProfileId !== current.profileId) {
          throw new Error("Tunnel credential owner is invalid");
        }
        rmSync(scopedPath, { force: true });
      } else if (legacyOwned && existsSync(this.vaultPath)) {
        const ownerProfileId = this.readCredentials(this.vaultPath).ownerProfileId;
        if (ownerProfileId !== current.profileId && ownerProfileId !== null) {
          throw new Error("Tunnel credential owner is invalid");
        }
        rmSync(this.vaultPath, { force: true });
      }
      if (this.stateProfileId === current.profileId ||
          (this.stateProfileId === null && legacyOwned)) {
        this.stateProfileId = null;
        this.activeScope = READ_ONLY_TUNNEL_SCOPE;
        return this.setState({
          status: "unconfigured",
          configured: false,
          scope: this.activeScope,
          failureCode: null,
        });
      }
      return this.getStateForAccount(current);
    } finally {
      this.clearingCredentials = false;
    }
  }

  private async probe(pathname: "/healthz" | "/readyz"): Promise<boolean> {
    if (!this.healthBase) return false;
    try {
      const response = await fetch(new URL(pathname, this.healthBase), {
        cache: "no-store",
        signal: AbortSignal.timeout(1_500),
      });
      return response.status === 200;
    } catch {
      return false;
    }
  }

  private startHealthMonitor(): void {
    if (this.healthTimer) clearInterval(this.healthTimer);
    this.healthTimer = setInterval(() => {
      if (this.accountValidationInFlight || !this.child || this.stopping) return;
      this.accountValidationInFlight = true;
      const child = this.child;
      void (async () => {
        if (!await this.revalidateActiveAccount()) return;
        const [healthy, ready] = await Promise.all([
          this.probe("/healthz"), this.probe("/readyz"),
        ]);
        if (this.child !== child || this.stopping) return;
        this.consecutiveHealthFailures = healthy
          ? 0
          : this.consecutiveHealthFailures + 1;
        const observed = projectMcpTunnelProbeState({
          healthy,
          localReady: ready,
          controlPlaneAuthInvalidated: this.controlPlaneLogPath !== null &&
            hasRepeatedControlPlaneTokenInvalidation(this.controlPlaneLogPath),
        });
        this.setState({
          ...observed,
          processRunning: true,
          adminUiAvailable: healthy,
        });
        if (this.consecutiveHealthFailures >= 3 && this.child) {
          this.unexpectedExitReason = "health_failed";
          if (this.healthTimer) clearInterval(this.healthTimer);
          this.healthTimer = null;
          this.child.kill();
        }
      })().catch(() => undefined).finally(() => {
        this.accountValidationInFlight = false;
      });
    }, HEALTH_MONITOR_MS);
    this.healthTimer.unref();
  }

  async start(
    accountSessionId: string,
    scope: DesktopMcpTunnelScope = READ_ONLY_TUNNEL_SCOPE,
  ): Promise<DesktopMcpTunnelState> {
    if (this.starting) throw new Error("Tunnel start is in progress");
    this.starting = true;
    this.startingAccountSessionId = accountSessionId;
    try {
      return await this.startInternal(accountSessionId, scope);
    } finally {
      this.starting = false;
      this.startingAccountSessionId = null;
    }
  }

  private async startInternal(
    accountSessionId: string,
    scope: DesktopMcpTunnelScope,
  ): Promise<DesktopMcpTunnelState> {
    const cancellation = this.startCancellation;
    if (this.clearingCredentials) throw new Error("Tunnel credentials are being cleared");
    if (this.state.status === "blocked" &&
        this.state.failureCode !== "credentials_invalid" &&
        this.state.failureCode !== "vault_corrupt") {
      throw new Error(`Tunnel is blocked: ${this.state.failureCode ?? "unknown"}`);
    }
    const account = await this.options.resolveAccountForSession(accountSessionId);
    if (scope === "full_helix_agent" && account.accountType !== "developer") {
      throw new Error("mcp_tunnel_full_developer_account_required");
    }
    if (!existsSync(this.profileVaultPath(account.profileId)) &&
        !existsSync(this.vaultPath)) throw new Error("Configure the tunnel first");
    const vault = this.readCredentialsForAccount(account);
    if (this.child) {
      if (this.activeAccountSessionId !== accountSessionId) {
        throw new Error("Tunnel account session changed before scope transition");
      }
      if (scope !== this.activeScope) {
        return this.switchScope(accountSessionId, scope);
      }
      return this.state;
    }
    const credentials = vault.credentials;
    await this.options.routeScope?.(scope);
    try {
      const current = await this.options.resolveAccountForSession(accountSessionId);
      if (current.profileId !== account.profileId ||
          (scope === "full_helix_agent" && current.accountType !== "developer")) {
        throw new Error("Tunnel account session changed before process start");
      }
      this.readCredentialsForAccount(current);
      if (this.startCancellation !== cancellation) {
        throw new Error("Tunnel start was stopped before process launch");
      }
    } catch (error) {
      await this.options.routeScope?.(READ_ONLY_TUNNEL_SCOPE);
      throw error;
    }
    this.stateProfileId = vault.ownerProfileId;
    this.activeScope = scope;
    mkdirSync(this.runRoot, { recursive: true });
    const healthUrlFile = path.join(
      this.runRoot,
      `health-${process.pid}-${randomBytes(6).toString("hex")}.url`,
    );
    const env = buildMcpTunnelEnvironment({
      processEnv: process.env,
      credentials,
      runtimeOrigin: this.options.runtimeOrigin,
      desktopSessionSecret: this.options.desktopSessionSecret,
      accountSessionId,
      healthUrlFile,
      scope: this.activeScope,
      stableMcpRoute: this.options.stableMcpRoute,
    });
    this.stopping = false;
    this.activeAccountSessionId = accountSessionId;
    this.unexpectedExitReason = "process_exit";
    this.consecutiveHealthFailures = 0;
    this.healthBase = null;
    this.controlPlaneLogPath = `${healthUrlFile}.log`;
    this.setState({
      status: "starting",
      configured: true,
      scope: this.activeScope,
      processRunning: false,
      healthy: false,
      ready: false,
      adminUiAvailable: false,
      failureCode: null,
    });
    const child = spawn(this.options.binaryPath, ["run"], {
      cwd: path.dirname(this.options.binaryPath),
      env,
      stdio: ["ignore", "ignore", "ignore"],
      windowsHide: true,
    });
    this.child = child;
    child.once("spawn", () => {
      if (this.child === child) this.setState({ processRunning: true });
    });
    child.once("error", () => {
      if (this.child !== child) return;
      const accountSessionId = this.activeAccountSessionId;
      const previousScope = this.activeScope;
      this.child = null;
      this.activeAccountSessionId = null;
      this.healthBase = null;
      this.controlPlaneLogPath = null;
      if (this.healthTimer) clearInterval(this.healthTimer);
      this.healthTimer = null;
      this.activeScope = READ_ONLY_TUNNEL_SCOPE;
      this.setState({
        status: "degraded",
        scope: this.activeScope,
        processRunning: false,
        healthy: false,
        ready: false,
        adminUiAvailable: false,
        failureCode: "process_exit",
      });
      if (accountSessionId) {
        this.options.onUnexpectedExit?.({
          accountSessionId,
          previousScope,
          reason: "process_exit",
        });
      }
    });
    child.once("exit", () => {
      if (this.child !== child) return;
      const accountSessionId = this.activeAccountSessionId;
      const previousScope = this.activeScope;
      const reason = this.unexpectedExitReason;
      this.child = null;
      this.activeAccountSessionId = null;
      this.healthBase = null;
      this.controlPlaneLogPath = null;
      if (this.healthTimer) clearInterval(this.healthTimer);
      this.healthTimer = null;
      if (!this.stopping) {
        this.activeScope = READ_ONLY_TUNNEL_SCOPE;
        this.setState({
          status: "degraded",
          scope: this.activeScope,
          processRunning: false,
          healthy: false,
          ready: false,
          adminUiAvailable: false,
          failureCode: reason,
        });
        if (accountSessionId) {
          this.options.onUnexpectedExit?.({
            accountSessionId,
            previousScope,
            reason,
          });
        }
      }
    });

    const fileDeadline = Date.now() + HEALTH_URL_WAIT_MS;
    while (Date.now() < fileDeadline && this.child === child) {
      if (existsSync(healthUrlFile)) {
        const candidate = safeLoopbackAdminBase(readFileSync(healthUrlFile, "utf8"));
        if (candidate) {
          this.healthBase = candidate;
          break;
        }
      }
      await delay(HEALTH_POLL_MS);
    }
    if (!this.healthBase) {
      await this.stop();
      return this.setState({ status: "degraded", failureCode: "health_timeout" });
    }
    const readyDeadline = Date.now() + READY_WAIT_MS;
    while (Date.now() < readyDeadline && this.child === child) {
      const [healthy, ready] = await Promise.all([
        this.probe("/healthz"),
        this.probe("/readyz"),
      ]);
      const observed = projectMcpTunnelProbeState({
        healthy,
        localReady: ready,
        controlPlaneAuthInvalidated: this.controlPlaneLogPath !== null &&
          hasRepeatedControlPlaneTokenInvalidation(this.controlPlaneLogPath),
      });
      this.setState({
        ...observed,
        status: observed.ready ? "ready" : ready ? "degraded" : "starting",
        processRunning: true,
        adminUiAvailable: healthy,
      });
      if (ready) {
        this.startHealthMonitor();
        return this.state;
      }
      await delay(HEALTH_POLL_MS);
    }
    this.startHealthMonitor();
    return this.setState({
      status: "degraded",
      failureCode: "health_timeout",
    });
  }

  async switchScope(
    accountSessionId: string,
    scope: DesktopMcpTunnelScope,
  ): Promise<DesktopMcpTunnelState> {
    if (!this.child || !this.state.ready) {
      throw new Error("Tunnel must be ready before changing its capability scope");
    }
    if (this.activeAccountSessionId !== accountSessionId) {
      throw new Error("Tunnel account session changed before scope transition");
    }
    if (!this.supportsStableScopeRouting() || !this.options.routeScope) {
      throw new Error("Stable MCP scope routing is unavailable");
    }
    const child = this.child;
    const account = await this.options.resolveAccountForSession(accountSessionId);
    if (scope === "full_helix_agent" && account.accountType !== "developer") {
      throw new Error("mcp_tunnel_full_developer_account_required");
    }
    this.readCredentialsForAccount(account);
    if (this.child !== child || this.activeAccountSessionId !== accountSessionId) {
      throw new Error("Tunnel account session changed before scope transition");
    }
    await this.options.routeScope(scope);
    this.activeScope = scope;
    if (!await this.revalidateActiveAccount()) {
      if (!this.child) await this.options.routeScope(READ_ONLY_TUNNEL_SCOPE);
      throw new Error("Tunnel account session changed before scope transition");
    }
    return this.setState({ scope });
  }

  async stop(): Promise<DesktopMcpTunnelState> {
    this.startCancellation += 1;
    const child = this.child;
    if (!child) {
      await this.options.routeScope?.(READ_ONLY_TUNNEL_SCOPE);
      this.activeScope = READ_ONLY_TUNNEL_SCOPE;
      return this.setState({
        status: this.state.configured ? "stopped" : "unconfigured",
        scope: this.activeScope,
        processRunning: false,
        healthy: false,
        ready: false,
        adminUiAvailable: false,
        failureCode: null,
      });
    }
    this.stopping = true;
    if (this.healthTimer) clearInterval(this.healthTimer);
    this.healthTimer = null;
    this.setState({ status: "stopping", ready: false });
    const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
    child.kill();
    await Promise.race([exited, delay(5_000)]);
    if (this.child === child && child.exitCode === null) child.kill("SIGKILL");
    this.child = null;
    this.activeAccountSessionId = null;
    this.healthBase = null;
    this.controlPlaneLogPath = null;
    this.stopping = false;
    await this.options.routeScope?.(READ_ONLY_TUNNEL_SCOPE);
    this.activeScope = READ_ONLY_TUNNEL_SCOPE;
    return this.setState({
      status: this.state.configured ? "stopped" : "unconfigured",
      scope: this.activeScope,
      processRunning: false,
      healthy: false,
      ready: false,
      adminUiAvailable: false,
      failureCode: null,
    });
  }

  async stopForAccountSession(accountSessionId: string): Promise<DesktopMcpTunnelState> {
    const account = await this.options.resolveAccountForSession(accountSessionId);
    if (this.starting && this.startingAccountSessionId !== accountSessionId) {
      throw new Error("Tunnel account session changed before stop");
    }
    if (this.child && this.activeAccountSessionId !== accountSessionId) {
      throw new Error("Tunnel account session changed before stop");
    }
    if (!this.child && !this.starting) return this.getStateForAccount(account);
    await this.stop();
    return this.getStateForAccount(account);
  }

  getAdminUiUrl(): string | null {
    if (!this.healthBase || !this.state.adminUiAvailable) return null;
    return new URL("/ui", this.healthBase).toString();
  }
}
