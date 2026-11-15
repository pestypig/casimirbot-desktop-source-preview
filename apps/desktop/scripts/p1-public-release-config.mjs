import { createPublicKey } from "node:crypto";

export function resolveP1PublicReleaseConfig(env) {
  const optedIn = env.CASIMIR_PERSONAL_MCP_PUBLIC_RELEASE === "1";
  if (!optedIn) return null;
  if (env.CASIMIR_DESKTOP_RELEASE !== "1") {
    throw new Error("personal_p1_release_mode_required");
  }
  const keyId = env.CASIMIR_PERSONAL_MCP_DOMAIN_TRUST_KEY_ID?.trim() ?? "";
  const publicSpkiB64 = env.CASIMIR_PERSONAL_MCP_DOMAIN_PUBLIC_KEY_SPKI_B64?.trim() ?? "";
  if (!/^[A-Za-z0-9_.:-]{1,256}$/u.test(keyId) ||
      !/^[A-Za-z0-9+/]+={0,2}$/u.test(publicSpkiB64) ||
      publicSpkiB64.length > 1_024 || publicSpkiB64.length % 4 !== 0) {
    throw new Error("personal_p1_public_trust_required");
  }
  try {
    const bytes = Buffer.from(publicSpkiB64, "base64");
    if (bytes.toString("base64") !== publicSpkiB64 ||
        createPublicKey({ key: bytes, format: "der", type: "spki" })
          .asymmetricKeyType !== "ed25519") {
      throw new Error("invalid_public_key");
    }
  } catch {
    throw new Error("personal_p1_public_trust_required");
  }
  return Object.freeze({
    schema: "casimirbot.personal_p1_public_release/1",
    keyId, publicSpkiB64,
  });
}

export function isPersonalMcpStdioBuildEnabled(privateBuild, publicConfig) {
  return privateBuild === true ||
    (publicConfig !== null && typeof publicConfig === "object");
}
