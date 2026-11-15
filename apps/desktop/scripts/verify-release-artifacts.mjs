import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { assertReleaseSliceIdentity } from "./release-slice-audit-lib.mjs";
import updateChannelConfig from "./desktop-update-channel.cjs";
import { signDesktopReleaseManifest } from "./desktop-release-manifest.mjs";

const { resolveDesktopUpdateChannel } = updateChannelConfig;
const updateChannel = resolveDesktopUpdateChannel({ releaseMode: true });

const desktopRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const releaseRoot = path.resolve(
  process.env.DESKTOP_RELEASE_DIR ?? path.join(desktopRoot, "release"),
);
const fail = (message) => {
  throw new Error(`[desktop-release-artifacts] ${message}`);
};
const digest = (algorithm, bytes, encoding) =>
  createHash(algorithm).update(bytes).digest(encoding);
const fileSha256 = async (file) => {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest("hex");
};

const packageJson = JSON.parse(
  await readFile(path.join(desktopRoot, "package.json"), "utf8"),
);
const runtimeManifestBytes = await readFile(
  path.join(desktopRoot, "runtime", "runtime-manifest.json"),
);
const runtimeManifest = JSON.parse(runtimeManifestBytes.toString("utf8"));
const releaseSliceManifestBytes = await readFile(
  path.join(desktopRoot, "release-slice.v1.json"),
);
const releaseSliceManifestSha256 = digest(
  "sha256",
  releaseSliceManifestBytes,
  "hex",
);
assertReleaseSliceIdentity(runtimeManifest, releaseSliceManifestSha256);
const latestBytes = await readFile(path.join(releaseRoot, "latest.yml"));
const latest = parseYaml(latestBytes.toString("utf8"));

if (!latest || latest.version !== packageJson.version) {
  fail("latest.yml version does not match desktop package version");
}
if (!Array.isArray(latest.files) || latest.files.length < 1) {
  fail("latest.yml does not contain update files");
}

const verifiedFiles = [];
for (const entry of latest.files) {
  const relative = typeof entry?.url === "string" ? entry.url : null;
  if (!relative || path.basename(relative) !== relative) {
    fail("latest.yml contains an invalid update artifact path");
  }
  const absolute = path.join(releaseRoot, relative);
  const bytes = await readFile(absolute);
  const sha512 = digest("sha512", bytes, "base64");
  if (sha512 !== entry.sha512) {
    fail(`SHA-512 mismatch for ${relative}`);
  }
  verifiedFiles.push({
    file: relative,
    size: bytes.length,
    sha256: digest("sha256", bytes, "hex"),
    sha512,
  });
}

if (typeof latest.path !== "string" || !verifiedFiles.some((entry) => entry.file === latest.path)) {
  fail("latest.yml primary path is not in the verified file list");
}
if (latest.sha512 !== verifiedFiles.find((entry) => entry.file === latest.path)?.sha512) {
  fail("latest.yml primary SHA-512 does not match its file entry");
}

const expectedInstaller = `CasimirBot-${packageJson.version}-x64-setup.exe`;
if (latest.path !== expectedInstaller) {
  fail(`primary installer must be ${expectedInstaller}`);
}

const blockmapName = `${latest.path}.blockmap`;
const blockmapBytes = await readFile(path.join(releaseRoot, blockmapName));
verifiedFiles.push({
  file: blockmapName,
  size: blockmapBytes.length,
  sha256: digest("sha256", blockmapBytes, "hex"),
  sha512: digest("sha512", blockmapBytes, "base64"),
});

const signatureReceiptPath =
  process.env.DESKTOP_SIGNATURE_RECEIPT ??
  path.join(releaseRoot, "authenticode-receipt.json");
const signatureReceipt = JSON.parse(await readFile(signatureReceiptPath, "utf8"));
const publisherName = process.env.WINDOWS_PUBLISHER_NAME?.trim();
if (!publisherName || signatureReceipt.publisher_name !== publisherName) {
  fail("Authenticode receipt publisher does not match WINDOWS_PUBLISHER_NAME");
}
for (const file of verifiedFiles.filter((entry) => entry.file.endsWith(".exe"))) {
  const signature = signatureReceipt.files?.find((entry) => entry.file === file.file);
  if (!signature || signature.status !== "Valid" || !signature.signer_thumbprint) {
    fail(`missing valid Authenticode receipt for ${file.file}`);
  }
  if (signature.sha256 !== file.sha256) {
    fail(`Authenticode receipt SHA-256 does not match ${file.file}`);
  }
}

const installedRoot = path.join(releaseRoot, "win-unpacked");
const installedExecutableSha256 = await fileSha256(
  path.join(installedRoot, "CasimirBot.exe"));
const installedAppAsarSha256 = await fileSha256(
  path.join(installedRoot, "resources", "app.asar"));
const installedRuntimeManifestSha256 = await fileSha256(
  path.join(installedRoot, "resources", "runtime", "runtime-manifest.json"));
if (installedRuntimeManifestSha256 !== digest("sha256", runtimeManifestBytes, "hex")) {
  fail("installed runtime manifest does not match the staged release slice");
}
const installedPackageSha256 = digest("sha256", JSON.stringify([
  "casimir.setup_contract_package.v1", installedExecutableSha256,
  installedAppAsarSha256, installedRuntimeManifestSha256,
]), "hex");

const releaseManifest = {
  // Older signed desktop updaters accept only schema v1. The signed
  // installedPackage extension is still verified by current clients and the
  // publication gate, so they can update without losing package identity.
  schema: "casimir_desktop_release_manifest/1",
  version: packageJson.version,
  binaryRepository: updateChannel.binaryRepository,
  sourceCommit: runtimeManifest.sourceCommit,
  runtimeManifestSha256: digest("sha256", runtimeManifestBytes, "hex"),
  updaterMetadataSha256: digest("sha256", latestBytes, "hex"),
  releaseSliceManifestSha256,
  dependencyClosureStatus: runtimeManifest.dependencyClosureStatus,
  publisherName,
  installedPackage: {
    executableSha256: installedExecutableSha256,
    appAsarSha256: installedAppAsarSha256,
    runtimeManifestSha256: installedRuntimeManifestSha256,
    packageSha256: installedPackageSha256,
  },
  files: verifiedFiles,
};
const manifestBytes = Buffer.from(`${JSON.stringify(releaseManifest, null, 2)}\n`, "utf8");
await writeFile(path.join(releaseRoot, "release-manifest.json"), manifestBytes);
const manifestSignature = signDesktopReleaseManifest(
  manifestBytes,
  process.env.CASIMIR_DESKTOP_RELEASE_MANIFEST_PRIVATE_KEY ?? "",
);
await writeFile(
  path.join(releaseRoot, "release-manifest.sig"),
  `${manifestSignature.toString("base64")}\n`,
  "utf8",
);

const releaseNames = (await readdir(releaseRoot)).sort();
console.log(
  `[desktop-release-artifacts] PASS version=${packageJson.version} files=${verifiedFiles.length} metadata_sha256=${releaseManifest.updaterMetadataSha256} directory_entries=${releaseNames.length}`,
);
