import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { verifySignedInstalledPackage, type InstalledPackageHashes } from
  "./signed-installed-package";

const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;
const repositoryPattern = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u;
const MAX_MANIFEST_BYTES = 128 * 1024;
const MAX_SIGNATURE_BYTES = 512;

const boundedRead = async (file: string, maximum: number): Promise<Buffer> => {
  const details = await stat(file);
  if (!details.isFile() || details.size < 1 || details.size > maximum)
    throw new Error("installed_package_proof_invalid");
  return readFile(file);
};

const boundedDownload = async (url: string, maximum: number,
  fetcher: typeof fetch): Promise<Buffer> => {
  const response = await fetcher(url, { redirect: "follow", cache: "no-store",
    signal: AbortSignal.timeout(5_000) });
  if (!response.ok || !response.body) throw new Error("installed_package_proof_unavailable");
  const chunks: Uint8Array[] = [];
  let count = 0;
  const reader = response.body.getReader();
  try {
    while (true) {
      const next = await reader.read();
      if (next.done) break;
      count += next.value.length;
      if (count > maximum) throw new Error("installed_package_proof_invalid");
      chunks.push(next.value);
    }
  } finally { reader.releaseLock(); }
  if (count < 1) throw new Error("installed_package_proof_invalid");
  return Buffer.concat(chunks);
};

/** A detached release-key signature authenticates either source. The local
 * cache is only an optional offline copy, never a trusted assertion. */
export async function loadSignedInstalledPackageProof(input: Readonly<{
  version: string;
  repository: string;
  publisher: string;
  publicKeyPem: string;
  current: InstalledPackageHashes;
  cacheRoot: string;
  fetcher?: typeof fetch;
}>): Promise<Readonly<{ version: string; sourceCommit: string;
  executableSha256: string; packageSha256: string }> | null> {
  if (!versionPattern.test(input.version) ||
      !repositoryPattern.test(input.repository) ||
      !path.isAbsolute(input.cacheRoot)) return null;
  const verify = (manifestBytes: Buffer, signatureBytes: Buffer) =>
    verifySignedInstalledPackage({ manifestBytes,
      signatureText: signatureBytes.toString("utf8"),
      publicKeyPem: input.publicKeyPem,
      expectedVersion: input.version,
      expectedRepository: input.repository,
      expectedPublisher: input.publisher,
      current: input.current });
  try {
    const directory = path.join(input.cacheRoot, input.version);
    const [manifest, signature] = await Promise.all([
      boundedRead(path.join(directory, "release-manifest.json"),
        MAX_MANIFEST_BYTES),
      boundedRead(path.join(directory, "release-manifest.sig"),
        MAX_SIGNATURE_BYTES),
    ]);
    const local = verify(manifest, signature);
    if (local) return local;
  } catch { /* A missing or invalid optional cache grants nothing. */ }
  const root = `https://github.com/${input.repository}/releases/download/` +
    `desktop-v${input.version}`;
  try {
    const fetcher = input.fetcher ?? globalThis.fetch;
    const [manifest, signature] = await Promise.all([
      boundedDownload(`${root}/release-manifest.json`, MAX_MANIFEST_BYTES, fetcher),
      boundedDownload(`${root}/release-manifest.sig`, MAX_SIGNATURE_BYTES, fetcher),
    ]);
    return verify(manifest, signature);
  } catch { return null; }
}
