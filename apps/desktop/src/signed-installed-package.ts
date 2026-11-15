import { createHash, createPublicKey, verify } from "node:crypto";

const hash = /^[a-f0-9]{64}$/u;
const commit = /^[a-f0-9]{40}$/u;
const version = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;

export type InstalledPackageHashes = Readonly<{
  executableSha256: string;
  appAsarSha256: string;
  runtimeManifestSha256: string;
  packageSha256: string;
}>;

export const setupContractPackageSha256 = (input: Readonly<{
  executableSha256: string;
  appAsarSha256: string;
  runtimeManifestSha256: string;
}>): string => createHash("sha256").update(JSON.stringify([
  "casimir.setup_contract_package.v1", input.executableSha256,
  input.appAsarSha256, input.runtimeManifestSha256,
])).digest("hex");

/** Verifies the release-key signature and the exact running package bytes.
 * This is only package evidence; account, installation, task, lease, revocation
 * and every underlying permission still require separate checks. */
export function verifySignedInstalledPackage(input: Readonly<{
  manifestBytes: Buffer;
  signatureText: string;
  publicKeyPem: string;
  expectedVersion: string;
  expectedRepository: string;
  expectedPublisher: string;
  current: InstalledPackageHashes;
}>): Readonly<{ version: string; sourceCommit: string;
  executableSha256: string; packageSha256: string }> | null {
  if (!version.test(input.expectedVersion) || !input.publicKeyPem ||
      !input.expectedRepository || !input.expectedPublisher ||
      ![input.current.executableSha256, input.current.appAsarSha256,
        input.current.runtimeManifestSha256, input.current.packageSha256]
        .every(value => hash.test(value))) return null;
  try {
    const encoded = input.signatureText.trim();
    if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)) return null;
    const signature = Buffer.from(encoded, "base64");
    if (signature.length !== 64 || !verify(null, input.manifestBytes,
      createPublicKey(input.publicKeyPem), signature)) return null;
    const manifest = JSON.parse(input.manifestBytes.toString("utf8")) as
      Record<string, unknown>;
    if (!["casimir_desktop_release_manifest/1",
          "casimir_desktop_release_manifest/2"].includes(String(manifest.schema)) ||
        manifest.version !== input.expectedVersion ||
        manifest.binaryRepository !== input.expectedRepository ||
        manifest.publisherName !== input.expectedPublisher ||
        !commit.test(String(manifest.sourceCommit ?? ""))) return null;
    const installed = manifest.installedPackage;
    if (!installed || typeof installed !== "object" || Array.isArray(installed))
      return null;
    const payload = installed as Record<string, unknown>;
    if (![payload.executableSha256, payload.appAsarSha256,
      payload.runtimeManifestSha256, payload.packageSha256]
      .every(value => typeof value === "string" && hash.test(value))) return null;
    if (payload.executableSha256 !== input.current.executableSha256 ||
        payload.appAsarSha256 !== input.current.appAsarSha256 ||
        payload.runtimeManifestSha256 !== input.current.runtimeManifestSha256 ||
        payload.packageSha256 !== input.current.packageSha256 ||
        manifest.runtimeManifestSha256 !== payload.runtimeManifestSha256 ||
        payload.packageSha256 !== setupContractPackageSha256({
          executableSha256: payload.executableSha256 as string,
          appAsarSha256: payload.appAsarSha256 as string,
          runtimeManifestSha256: payload.runtimeManifestSha256 as string,
        })) return null;
    return { version: input.expectedVersion,
      sourceCommit: manifest.sourceCommit as string,
      executableSha256: input.current.executableSha256,
      packageSha256: input.current.packageSha256 };
  } catch { return null; }
}
