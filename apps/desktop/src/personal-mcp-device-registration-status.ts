import { createPublicKey, type KeyObject } from "node:crypto";
import type { PersonalMcpDomainAuthority,
  PersonalMcpDomainAuthorityTarget } from
  "../../../server/services/helix-account/personal-mcp-service-admission";

const deny = (): never => {
  throw new Error("personal_mcp_domain_trust_required");
};

export function parsePersonalMcpDomainTrust(env: NodeJS.ProcessEnv):
  Readonly<{ publicKey: KeyObject; keyId: string }> | null {
  const keyId = env.CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID?.trim() ?? "";
  const encoded = env.CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64?.trim() ?? "";
  if (!keyId || !encoded) return null;
  if (keyId.length > 256 || !/^[A-Za-z0-9_.:-]+$/u.test(keyId) ||
      encoded.length > 1024 || encoded.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)) return deny();
  try {
    const bytes = Buffer.from(encoded, "base64");
    if (bytes.toString("base64") !== encoded) return deny();
    const publicKey = createPublicKey({ key: bytes, format: "der", type: "spki" });
    if (publicKey.asymmetricKeyType !== "ed25519") return deny();
    return Object.freeze({ publicKey, keyId });
  } catch { return deny(); }
}

export function isApprovedPersonalMcpDomainRegistration(
  target: PersonalMcpDomainAuthorityTarget,
  authority: PersonalMcpDomainAuthority | null,
): boolean {
  return Boolean(authority &&
    authority.auth0Subject === target.auth0Subject &&
    authority.installationId === target.installationId &&
    authority.deviceId === target.deviceId &&
    authority.accountType === "user" &&
    authority.emailVerified === true &&
    authority.accountDeleted === false &&
    authority.installationStatus === "active" &&
    authority.factorStatus === "active" &&
    Number.isSafeInteger(authority.accountIdentityBindingRevision) &&
    authority.accountIdentityBindingRevision >= 0 &&
    authority.factorIdentityBindingRevision ===
      authority.accountIdentityBindingRevision &&
    Number.isSafeInteger(authority.recoveryGeneration) &&
    authority.recoveryGeneration >= 0 &&
    Number.isSafeInteger(authority.factorGeneration) &&
    authority.factorGeneration >= 1);
}
