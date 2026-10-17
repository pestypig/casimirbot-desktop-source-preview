import { createHash, createPublicKey, verify } from "node:crypto";
import { createReadStream } from "node:fs";
import path from "node:path";

type UpdaterFile = Readonly<{ url: string; sha512: string }>;

const SHA256 = /^[a-f0-9]{64}$/u;
const SHA512 = /^[A-Za-z0-9+/]{86}==$/u;
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;

const fail = (): never => { throw new Error("release_manifest_verification_failed"); };
const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

const readRequiredAsset = async (url: string, fetcher: typeof fetch): Promise<Buffer> => {
  // GitHub release asset URLs redirect to its asset CDN. The detached
  // signature and hashes below authenticate the returned bytes.
  const response = await fetcher(url, { cache: "no-store", redirect: "follow" });
  if (!response.ok) fail();
  return Buffer.from(await response.arrayBuffer());
};

const parseManifest = (bytes: Buffer): Record<string, unknown> => {
  try { return JSON.parse(bytes.toString("utf8")) as Record<string, unknown>; }
  catch { return fail(); }
};

const parseRootValue = (yaml: string, key: string): string | null => {
  const match = yaml.match(new RegExp(`^${key}:\\s*([^\\r\\n#]+)\\s*$`, "mu"));
  return match?.[1]?.trim().replace(/^["']|["']$/gu, "") ?? null;
};

export async function verifyDesktopUpdateCandidate(input: {
  repository: string;
  version: string;
  expectedPublisher: string;
  publicKeyPem: string;
  files: readonly UpdaterFile[];
  fetcher?: typeof fetch;
}): Promise<{ fileName: string; sha256: string; version: string }> {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u.test(input.repository) ||
      !SEMVER.test(input.version) || !input.expectedPublisher || !input.publicKeyPem) fail();
  const fetcher = input.fetcher ?? globalThis.fetch;
  const releaseRoot = `https://github.com/${input.repository}/releases/download/desktop-v${input.version}`;
  const [manifestBytes, signatureBytes, latestBytes] = await Promise.all([
      readRequiredAsset(`${releaseRoot}/release-manifest.json`, fetcher),
      readRequiredAsset(`${releaseRoot}/release-manifest.sig`, fetcher),
      readRequiredAsset(`${releaseRoot}/latest.yml`, fetcher),
  ]).catch(() => fail());
  const manifest = parseManifest(manifestBytes);
  let signature: Buffer;
  try {
    const encoded = signatureBytes.toString("utf8").trim();
    if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(encoded)) fail();
    signature = Buffer.from(encoded, "base64");
    if (!createPublicKey(input.publicKeyPem) || !verify(null, manifestBytes, createPublicKey(input.publicKeyPem), signature)) fail();
  } catch { fail(); }

  if (manifest.schema !== "casimir_desktop_release_manifest/1" ||
      manifest.binaryRepository !== input.repository ||
      manifest.version !== input.version ||
      manifest.publisherName !== input.expectedPublisher ||
      !SHA256.test(String(manifest.updaterMetadataSha256 ?? "")) ||
      sha256(latestBytes) !== manifest.updaterMetadataSha256) fail();

  const latestYaml = latestBytes.toString("utf8");
  const latestVersion = parseRootValue(latestYaml, "version");
  const installerFileName = `CasimirBot-${input.version}-x64-setup.exe`;
  const installerPath = parseRootValue(latestYaml, "path");
  const installerSha512 = parseRootValue(latestYaml, "sha512");
  if (latestVersion !== input.version || installerPath !== installerFileName ||
      !installerSha512 || !SHA512.test(installerSha512)) fail();

  const manifestFiles = Array.isArray(manifest.files) ? manifest.files : [];
  const installer = manifestFiles.find((item) =>
    item && typeof item === "object" && (item as Record<string, unknown>).file === installerFileName,
  ) as Record<string, unknown> | undefined;
  const feedFile = input.files.find((item) => item.url === installerFileName);
  if (!installer) throw new Error("release_manifest_verification_failed");
  const installerSha256 = String(installer.sha256 ?? "");
  if (!SHA256.test(installerSha256) || installer.sha512 !== installerSha512 ||
      !feedFile || feedFile.sha512 !== installerSha512) fail();
  return { fileName: installerFileName, sha256: installerSha256, version: input.version };
}

export async function verifyDownloadedDesktopUpdatePackage(
  downloadedPaths: readonly string[],
  expected: { fileName: string; sha256: string },
): Promise<boolean> {
  const installerPath = downloadedPaths.find((filePath) => path.basename(filePath) === expected.fileName);
  if (!installerPath || !SHA256.test(expected.sha256)) return false;
  const hash = createHash("sha256");
  try {
    for await (const chunk of createReadStream(installerPath)) hash.update(chunk);
  } catch {
    return false;
  }
  return hash.digest("hex") === expected.sha256;
}
