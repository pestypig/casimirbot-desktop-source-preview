import { createHash } from "node:crypto";
import { deepStrictEqual } from "node:assert";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSiteReleaseMetadata } from "./site-release-metadata-lib.mjs";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sha512 = (bytes) => createHash("sha512").update(bytes).digest("base64");
const fail = (message) => { throw new Error(`[desktop-publish-bundle] ${message}`); };

export async function verifyPublishBundle({
  releaseRoot,
  releaseTag,
  sourceSha,
  installerSha256,
  repository,
  manifestPublicKey,
}) {
  if (!/^desktop-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/.test(releaseTag ?? "")) {
    fail("invalid release tag");
  }
  if (!/^[a-f0-9]{40}$/.test(sourceSha ?? "") || !/^[a-f0-9]{64}$/.test(installerSha256 ?? "")) {
    fail("source commit and installer SHA-256 are required owner attestations");
  }
  if (repository !== "pestypig/casimirbot-desktop-releases") {
    fail("unexpected binary repository");
  }
  const version = releaseTag.slice("desktop-v".length);
  const installerName = `CasimirBot-${version}-x64-setup.exe`;
  const expectedFiles = [
    installerName,
    `${installerName}.blockmap`,
    "latest.yml",
    "release-manifest.json",
    "release-manifest.sig",
    "authenticode-receipt.json",
    "casimir-gate-receipt.json",
    "site-release-metadata.json",
  ];
  const entries = await readdir(releaseRoot, { withFileTypes: true });
  if (entries.length !== expectedFiles.length ||
      entries.some((entry) => !entry.isFile() || !expectedFiles.includes(entry.name))) {
    fail("downloaded bundle must contain only the eight approved regular files");
  }
  const read = (name) => readFile(path.join(releaseRoot, name));
  const manifestBytes = await read("release-manifest.json");
  const manifest = JSON.parse(manifestBytes.toString("utf8"));
  if (manifest.sourceCommit !== sourceSha || manifest.binaryRepository !== repository) {
    fail("signed manifest source or binary repository does not match owner attestation");
  }
  const installed = manifest.installedPackage;
  const validInstalled = installed &&
    ["executableSha256", "appAsarSha256", "runtimeManifestSha256",
      "packageSha256"].every(key => /^[a-f0-9]{64}$/.test(installed[key] ?? "")) &&
    installed.runtimeManifestSha256 === manifest.runtimeManifestSha256 &&
    installed.packageSha256 === sha256(JSON.stringify([
      "casimir.setup_contract_package.v1", installed.executableSha256,
      installed.appAsarSha256, installed.runtimeManifestSha256,
    ]));
  if (!["casimir_desktop_release_manifest/1",
    "casimir_desktop_release_manifest/2"].includes(manifest.schema) ||
    !validInstalled) {
    fail("signed manifest installed-package evidence is invalid");
  }
  const latestBytes = await read("latest.yml");
  if (sha256(latestBytes) !== manifest.updaterMetadataSha256) {
    fail("updater metadata does not match signed manifest");
  }
  if (!Array.isArray(manifest.files) || manifest.files.length !== 2 ||
      expectedFiles.slice(0, 2).some((name) => !manifest.files.some((file) => file.file === name))) {
    fail("signed manifest must enumerate installer and blockmap exactly");
  }
  for (const entry of manifest.files) {
    const bytes = await read(entry.file);
    if (bytes.length !== entry.size || sha256(bytes) !== entry.sha256 || sha512(bytes) !== entry.sha512) {
      fail(`signed manifest artifact hash or size mismatch: ${entry.file}`);
    }
  }
  const installerBytes = await read(installerName);
  if (sha256(installerBytes) !== installerSha256) {
    fail("installer SHA-256 does not match owner attestation");
  }
  const recordedMetadata = JSON.parse((await read("site-release-metadata.json")).toString("utf8"));
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "casimir-publish-verify-"));
  try {
    const expectedMetadata = await createSiteReleaseMetadata({
      releaseRoot,
      repository,
      manifestPublicKey,
      releaseTag,
      generatedAt: recordedMetadata.generatedAt,
      outputPath: path.join(temporaryRoot, "recomputed-site-release-metadata.json"),
    });
    deepStrictEqual(recordedMetadata, expectedMetadata);
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
  if (recordedMetadata.sourceCommit !== sourceSha || recordedMetadata.status.release.sha256 !== installerSha256) {
    fail("site approval metadata does not match owner attestation");
  }
  return { releaseTag, sourceSha, installerSha256, repository };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await verifyPublishBundle({
    releaseRoot: path.resolve(process.argv[2] ?? ""),
    releaseTag: process.env.RELEASE_TAG,
    sourceSha: process.env.SOURCE_SHA,
    installerSha256: process.env.INSTALLER_SHA256,
    repository: process.env.CASIMIR_DESKTOP_BINARY_REPOSITORY,
    manifestPublicKey: process.env.CASIMIR_DESKTOP_RELEASE_MANIFEST_PUBLIC_KEY,
  });
  console.log(`[desktop-publish-bundle] PASS tag=${result.releaseTag} commit=${result.sourceSha} installer_sha256=${result.installerSha256}`);
}
