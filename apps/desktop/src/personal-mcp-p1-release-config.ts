import { parsePersonalMcpDomainTrust } from
  "./personal-mcp-device-registration-status";

type PublicConfig = Readonly<{
  schema: "casimirbot.personal_p1_public_release/1";
  keyId: string;
  publicSpkiB64: string;
}>;

const nativeP1Keys = [
  "CASIMIR_PERSONAL_TOTP_DEVICE_REGISTRATION",
  "CASIMIR_PERSONAL_MCP_P1_CONTEXT",
  "CASIMIR_PERSONAL_MCP_P1_ISSUE",
  "CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID",
  "CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64",
  "CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE",
  "CASIMIR_PERSONAL_MCP_DOMAIN_ISSUER",
  "CASIMIR_PERSONAL_MCP_DOMAIN_KEY_ID",
  "CASIMIR_PERSONAL_MCP_DOMAIN_SIGNING_KEY_PKCS8_B64",
  "CASIMIR_PRIVATE_SETUP_CONTRACT",
  "CASIMIR_DISCORD_PERSONAL_STREAM_NATIVE",
  "CASIMIR_DISCORD_AGENT_TASK_CLIENT_ENABLED",
] as const;

export function resolvePersonalMcpP1RuntimeEnvironment(input: Readonly<{
  releaseBuild: boolean;
  compiledConfig: unknown;
  processEnv: NodeJS.ProcessEnv;
}>): NodeJS.ProcessEnv {
  if (!input.releaseBuild) return input.processEnv;
  const environment = { ...input.processEnv };
  for (const key of nativeP1Keys) delete environment[key];
  const config = input.compiledConfig;
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return environment;
  }
  const candidate = config as Partial<PublicConfig>;
  if (candidate.schema !== "casimirbot.personal_p1_public_release/1" ||
      typeof candidate.keyId !== "string" ||
      typeof candidate.publicSpkiB64 !== "string") return environment;
  try {
    if (!parsePersonalMcpDomainTrust({
      CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID: candidate.keyId,
      CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64:
        candidate.publicSpkiB64,
    })) return environment;
  } catch { return environment; }
  return { ...environment,
    CASIMIR_PERSONAL_TOTP_DEVICE_REGISTRATION: "1",
    CASIMIR_PERSONAL_MCP_P1_CONTEXT: "1",
    CASIMIR_PERSONAL_MCP_P1_ISSUE: "1",
    CASIMIR_DISCORD_PERSONAL_STREAM_NATIVE: "1",
    // Client availability only: protected storage, public OAuth configuration
    // and independent finite same-profile task grants still admit each call.
    CASIMIR_DISCORD_AGENT_TASK_CLIENT_ENABLED: "1",
    CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID: candidate.keyId,
    CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64:
      candidate.publicSpkiB64,
  };
}

export function isSignedP1SetupContractEnabled(input: Readonly<{
  releaseBuild: boolean;
  packagedBuild: boolean;
  environment: NodeJS.ProcessEnv;
}>): boolean {
  if (!input.releaseBuild || !input.packagedBuild ||
      input.environment.CASIMIR_PERSONAL_MCP_P1_CONTEXT !== "1" ||
      input.environment.CASIMIR_PERSONAL_MCP_P1_ISSUE !== "1") return false;
  try { return parsePersonalMcpDomainTrust(input.environment) !== null; }
  catch { return false; }
}

/** The local Codex transcript preview requires the same signed P1 admission
 * as the ordinary-account setup contract. Each read still verifies the exact
 * owner binding before and after asking the local Codex app-server. */
export function isCodexMirrorBuildEnabled(input: Readonly<{
  privateBuild: boolean;
  releaseBuild: boolean;
  packagedBuild: boolean;
  environment: NodeJS.ProcessEnv;
}>): boolean {
  return input.privateBuild || isSignedP1SetupContractEnabled(input);
}
