import { createHash, type KeyObject } from "node:crypto";

const endpoint = new URL(
  "https://casimirbot.com/api/account/personal-totp/p1-configured",
);

export async function isPersonalMcpP1WebsiteConfigured(
  expected: Readonly<{ keyId: string; publicKey: KeyObject }>,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const publicSpkiSha256 = createHash("sha256")
      .update(expected.publicKey.export({ format: "der", type: "spki" }))
      .digest("hex");
    const response = await fetchImpl(endpoint, {
      method: "GET",
      headers: { Accept: "application/json" },
      redirect: "error", cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status !== 200) return false;
    const body = await response.json() as Record<string, unknown>;
    return body?.schema === "casimirbot.personal_p1_site_configuration/1" &&
      body.configured === true && body.domain_key_id === expected.keyId &&
      body.domain_public_spki_sha256 === publicSpkiSha256;
  } catch { return false; }
}
