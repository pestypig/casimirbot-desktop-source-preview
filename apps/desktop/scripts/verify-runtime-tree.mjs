import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import asar from "@electron/asar";
import { assertPrivateExecutable, isTrustedPrivateBuildPath } from "./private-dev-channel.mjs";
import { assertReleaseSliceIdentity } from "./release-slice-audit-lib.mjs";
import { resolveCurrentP8qDocumentChain } from "./nhm2-research-document-chain.mjs";
import { verifyStagedSolarRuntime } from './solar-runtime-staging-lib.mjs';
import { isSignedCopyOfStagedPe, peExecutableContentSha256 } from "./pe-signature-content.mjs";
import {
  assertNoRequiredCodexRuntimePackage,
  assertProviderNeutralRuntimeTree,
} from "./provider-neutral-runtime-guard-lib.mjs";

const desktopRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const repoRoot = path.resolve(desktopRoot, "..", "..");
const packageArgument = process.argv.slice(2);
const expectPrivateDeveloperAccess = packageArgument[2] === "--expect-private-developer-access";
if (packageArgument.length &&
    ((packageArgument.length !== 2 && !(packageArgument.length === 3 && expectPrivateDeveloperAccess)) ||
      packageArgument[0] !== "--package-dir")) {
  throw new Error("Usage: verify-runtime-tree.mjs [--package-dir <desktop build/win-unpacked> [--expect-private-developer-access]]");
}
const packageRoot = path.resolve(desktopRoot, packageArgument[1] ?? "release/win-unpacked");
const buildRoot = realpathSync.native(path.dirname(packageRoot));
const desktopReal = realpathSync.native(desktopRoot);
const selectedBuild = packageArgument.length === 0
  ? buildRoot === path.join(desktopReal, "release")
  : isTrustedPrivateBuildPath(desktopReal, buildRoot) &&
    /^release-[A-Za-z0-9][A-Za-z0-9.-]*$/u.test(path.basename(buildRoot));
if (!selectedBuild || path.basename(packageRoot) !== "win-unpacked") {
  throw new Error("Package must be an explicit trusted private win-unpacked build");
}
assertPrivateExecutable(path.join(packageRoot, "CasimirBot.exe"));
const packedRuntimeRoot = path.join(packageRoot, "resources", "runtime");
const minecraftFabricLoopbackLifecycleScript =
  "scripts/helix-minecraft-launch-fabric-loopback.ps1";
const minecraftFabricServerLifecycleScript = "scripts/helix-minecraft-start-fabric-server.ps1";
const minecraftHudForegroundScript = "scripts/helix-minecraft-hud-foreground.ps1";
const defaultRuntimeFrameContract = "server/services/runtime/profiles/499.json";
const canonicalResearchDocuments = [
  "docs/research/nhm2-current-status-whitepaper.md",
  "docs/research/nhm2-spherical-boson-star-v2-work-program.md",
  "docs/research/nhm2-p8p-turnaround-published-recovery-v1-result.md",
  ...await resolveCurrentP8qDocumentChain(repoRoot),
];
const rendererRoots = {
  built: path.join(repoRoot, "dist", "public"),
  staged: path.join(desktopRoot, "runtime", "dist", "public"),
  packed: path.join(packedRuntimeRoot, "dist", "public"),
};
const marketplaceRoots = {
  staged: path.join(desktopRoot, "runtime", "codex-marketplace"),
  packed: path.join(packedRuntimeRoot, "codex-marketplace"),
};
const tunnelPayloadRoots = {
  staged: path.join(desktopRoot, "runtime"),
  packed: packedRuntimeRoot,
};
const minecraftLifecycleRoots = {
  source: repoRoot,
  staged: path.join(desktopRoot, "runtime"),
  packed: packedRuntimeRoot,
};

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const hashTree = async (root, omittedRelativePaths = new Set()) => {
  const entries = [];
  const visit = async (directory) => {
    const children = await readdir(directory);
    children.sort((a, b) => a.localeCompare(b));
    for (const child of children) {
      const absolute = path.join(directory, child);
      const details = await stat(absolute);
      if (details.isDirectory()) {
        await visit(absolute);
      } else if (details.isFile()) {
        const relative = path.relative(root, absolute).replaceAll(path.sep, "/");
        if (omittedRelativePaths.has(relative)) continue;
        entries.push(`${relative}\0${sha256(await readFile(absolute))}`);
      }
    }
  };
  await visit(root);
  return { count: entries.length, sha256: sha256(entries.join("\n")) };
};

const stagedManifestPath = path.join(
  desktopRoot,
  "runtime",
  "runtime-manifest.json",
);
const packedManifestPath = path.join(
  packedRuntimeRoot,
  "runtime-manifest.json",
);
const stagedManifestBytes = await readFile(stagedManifestPath);
const packedManifestBytes = await readFile(packedManifestPath);
const manifest = JSON.parse(stagedManifestBytes.toString("utf8"));
assertNoRequiredCodexRuntimePackage(manifest.requiredRuntimePackages);
for (const dependency of ["@napi-rs/keyring", "astronomy-engine", "sharp"]) {
  if (!manifest.requiredRuntimePackages?.[dependency]) {
    throw new Error(`Desktop runtime manifest omits required service dependency: ${dependency}`);
  }
}
const appAsarPath = path.join(packageRoot, "resources", "app.asar");
const appAsarEntries = new Set(
  asar.listPackage(appAsarPath).map((entry) => entry.replaceAll("\\", "/").replace(/^\/+/, "")),
);
if (expectPrivateDeveloperAccess) {
  const sandboxPath = "scripts/companion-child-step-sandbox.mjs";
  const sandboxHash = manifest.companionChildSandbox?.sha256;
  if (manifest.companionChildSandbox?.path !== sandboxPath ||
      !/^[a-f0-9]{64}$/u.test(sandboxHash ?? "")) {
    throw new Error("Private companion sandbox manifest is invalid");
  }
  const sandboxReceipts = await Promise.all([
    path.join(desktopRoot, "dist", "companion-child-step-sandbox.mjs"),
    path.join(desktopRoot, "runtime", sandboxPath),
    path.join(packedRuntimeRoot, sandboxPath),
  ].map(async file => sha256(await readFile(file))));
  if (sandboxReceipts.some(receipt => receipt !== sandboxHash))
    throw new Error("Packaged companion sandbox differs from the verified build");
  const packagedHost = asar.extractFile(appAsarPath, path.join("dist", "main.cjs")).toString("utf8");
  if (!/CASIMIR_LOCAL_DEVELOPER_ACCESS_ENABLED:\s*true\s*\?\s*"1"\s*:\s*"0"/u.test(packagedHost) ||
      !/LocalDeveloperAccessController\(\{\s*enabled:\s*true/u.test(packagedHost)) {
    throw new Error("Packaged desktop host does not enable private local developer access");
  }
  const packagedPersonalMcp = asar.extractFile(appAsarPath,
    path.join("dist", "personal-mcp-stdio.cjs")).toString("utf8");
  if (!/(?:const|var) discoveryPath = process\.env\.CASIMIR_PERSONAL_MCP_PRIVATE_DISCOVERY_PATH;\s*if \(!discoveryPath\)/u
    .test(packagedPersonalMcp)) {
    throw new Error("Packaged desktop host does not enable the private personal MCP bridge");
  }
}
if (!appAsarEntries.has("dist/service.mjs") ||
    sha256(asar.extractFile(appAsarPath, path.join("dist", "service.mjs"))) !== manifest.serverSha256) {
  throw new Error("Packaged desktop service is missing or differs from the staged service");
}
for (const [dependency, version] of Object.entries(manifest.requiredRuntimePackages ?? {})) {
  const packagePath = path.join("node_modules", dependency, "package.json");
  if (!version || !appAsarEntries.has(packagePath.replaceAll("\\", "/"))) {
    throw new Error(`Packaged desktop service dependency is missing: ${dependency}@${version ?? "unspecified"}`);
  }
  const packaged = JSON.parse(asar.extractFile(appAsarPath, packagePath).toString("utf8"));
  if (packaged.version !== version) {
    throw new Error(`Packaged desktop service dependency version mismatch: ${dependency}@${packaged.version} != ${version}`);
  }
}
const providerNeutralRuntimeReceipts = Object.fromEntries(
  await Promise.all([
    ["staged", path.join(desktopRoot, "runtime")],
    ["packed", packedRuntimeRoot],
  ].map(async ([label, root]) => [
    label,
    await assertProviderNeutralRuntimeTree(root),
  ])),
);
if (
  manifest.providerNeutralAgentBoundary?.bundledAgentRuntime !== false ||
  manifest.providerNeutralAgentBoundary?.requiredAgentRuntimePackage !== false ||
  manifest.providerNeutralAgentBoundary?.codexMarketplaceClassification !==
    "release_required_client_adapter" ||
  manifest.providerNeutralAgentBoundary?.auditedFileCountBeforeManifest !==
    providerNeutralRuntimeReceipts.staged.fileCount - 1 ||
  providerNeutralRuntimeReceipts.staged.fileCount !==
    providerNeutralRuntimeReceipts.packed.fileCount
) {
  throw new Error("Desktop provider-neutral agent boundary receipt is invalid");
}
const releaseSliceManifestBytes = await readFile(
  path.join(desktopRoot, "release-slice.v1.json"),
);
assertReleaseSliceIdentity(manifest, sha256(releaseSliceManifestBytes));
if (sha256(stagedManifestBytes) !== sha256(packedManifestBytes)) {
  throw new Error(
    "Packaged runtime manifest does not exactly match the staged manifest",
  );
}
const minecraftLifecycleReceipts = Object.fromEntries(
  await Promise.all(
    Object.entries(minecraftLifecycleRoots).map(async ([label, root]) => [
      label,
      sha256(await readFile(
        path.join(root, minecraftFabricLoopbackLifecycleScript),
      )),
    ]),
  ),
);
if (
  manifest.minecraftFabricLoopbackLifecycle?.path !==
    minecraftFabricLoopbackLifecycleScript ||
  !/^[a-f0-9]{64}$/u.test(
    manifest.minecraftFabricLoopbackLifecycle?.sha256 ?? "",
  ) ||
  Object.values(minecraftLifecycleReceipts).some(
    (digest) =>
      digest !== manifest.minecraftFabricLoopbackLifecycle.sha256,
  )
) {
  throw new Error(
    `Minecraft Fabric loopback lifecycle mismatch: ${JSON.stringify(minecraftLifecycleReceipts)}`,
  );
}
const minecraftServerLifecycleReceipts = Object.fromEntries(await Promise.all(
  Object.entries(minecraftLifecycleRoots).map(async ([label, root]) => [label,
    sha256(await readFile(path.join(root, minecraftFabricServerLifecycleScript)))]),
));
if (manifest.minecraftFabricServerLifecycle?.path !== minecraftFabricServerLifecycleScript ||
    !/^[a-f0-9]{64}$/u.test(manifest.minecraftFabricServerLifecycle?.sha256 ?? "") ||
    Object.values(minecraftServerLifecycleReceipts).some(digest => digest !== manifest.minecraftFabricServerLifecycle.sha256)) {
  throw new Error(`Minecraft saved server lifecycle mismatch: ${JSON.stringify(minecraftServerLifecycleReceipts)}`);
}
const minecraftHudForegroundReceipts = Object.fromEntries(await Promise.all(
  Object.entries(minecraftLifecycleRoots).map(async ([label, root]) => [label,
    sha256(await readFile(path.join(root, minecraftHudForegroundScript)))]),
));
if (manifest.minecraftHudForegroundProbe?.path !== minecraftHudForegroundScript ||
    !/^[a-f0-9]{64}$/u.test(manifest.minecraftHudForegroundProbe?.sha256 ?? "") ||
    Object.values(minecraftHudForegroundReceipts).some(digest =>
      digest !== manifest.minecraftHudForegroundProbe.sha256)) {
  throw new Error(`Minecraft HUD foreground probe mismatch: ${JSON.stringify(minecraftHudForegroundReceipts)}`);
}
const receipts = Object.fromEntries(
  await Promise.all(
    Object.entries(rendererRoots).map(async ([label, root]) => [
      label,
      await hashTree(root, label === "built" ? new Set(["galaxymap.png"]) : new Set()),
    ]),
  ),
);
const hashes = Object.values(receipts).map((receipt) => receipt.sha256);
const counts = Object.values(receipts).map((receipt) => receipt.count);
if (
  new Set(hashes).size !== 1 ||
  new Set(counts).size !== 1 ||
  hashes[0] !== manifest.clientTreeSha256
) {
  throw new Error(
    `Desktop renderer tree mismatch: ${JSON.stringify({ manifest: manifest.clientTreeSha256, receipts })}`,
  );
}
for (const relative of canonicalResearchDocuments) {
  if (!manifest.allowlist?.includes(relative)) {
    throw new Error(`Canonical research document is missing from desktop staging allowlist: ${relative}`);
  }
  const documentHashes = Object.fromEntries(await Promise.all(
    [
      ["source", repoRoot],
      ["staged", path.join(desktopRoot, "runtime")],
      ["packed", packedRuntimeRoot],
    ].map(async ([label, root]) => [
      label,
      sha256(await readFile(path.join(root, relative))),
    ]),
  ));
  if (new Set(Object.values(documentHashes)).size !== 1) {
    throw new Error(`Canonical research document mismatch: ${relative} ${JSON.stringify(documentHashes)}`);
  }
}
if (!manifest.allowlist?.includes(defaultRuntimeFrameContract)) {
  throw new Error(`Default runtime frame contract is missing from desktop staging allowlist: ${defaultRuntimeFrameContract}`);
}
const runtimeFrameContractHashes = await Promise.all([
  repoRoot,
  path.join(desktopRoot, "runtime"),
  packedRuntimeRoot,
].map(async (root) => sha256(await readFile(path.join(root, defaultRuntimeFrameContract)))));
if (new Set(runtimeFrameContractHashes).size !== 1) {
  throw new Error(`Default runtime frame contract mismatch: ${defaultRuntimeFrameContract}`);
}
const marketplaceReceipts = Object.fromEntries(
  await Promise.all(
    Object.entries(marketplaceRoots).map(async ([label, root]) => [
      label,
      await hashTree(root),
    ]),
  ),
);
const marketplaceHashes = Object.values(marketplaceReceipts).map(
  (receipt) => receipt.sha256,
);
const marketplaceCounts = Object.values(marketplaceReceipts).map(
  (receipt) => receipt.count,
);
if (
  new Set(marketplaceHashes).size !== 1 ||
  new Set(marketplaceCounts).size !== 1 ||
  marketplaceHashes[0] !== manifest.codexMarketplaceTreeSha256
) {
  throw new Error(
    `Codex marketplace tree mismatch: ${JSON.stringify({ manifest: manifest.codexMarketplaceTreeSha256, receipts: marketplaceReceipts })}`,
  );
}

if (
  !manifest.tunnelClient ||
  typeof manifest.tunnelClient.version !== "string" ||
  !/^[a-f0-9]{64}$/u.test(manifest.tunnelClient.executableSha256 ?? "") ||
  !Number.isSafeInteger(manifest.tunnelClient.executableLength) ||
  manifest.tunnelClient.executableLength < 1 ||
  !/^[a-f0-9]{64}$/u.test(manifest.tunnelClient.executableContentSha256 ?? "")
) {
  throw new Error("Desktop tunnel-client receipt is missing or invalid");
}
const tunnelPayloads = Object.fromEntries(
  await Promise.all(
    Object.entries(tunnelPayloadRoots).map(async ([label, root]) => {
      const executable = await readFile(path.join(root, "bin", "tunnel-client.exe"));
      const license = await readFile(
        path.join(root, "licenses", "openai-tunnel-client-LICENSE"),
      );
      return [label, { executable, executableSha256: sha256(executable), licenseBytes: license.length }];
    }),
  ),
);
const tunnelPayloadReceipts = Object.fromEntries(Object.entries(tunnelPayloads).map(
  ([label, { executableSha256, licenseBytes }]) => [label, { executableSha256, licenseBytes }],
));
if (tunnelPayloads.staged.executableSha256 !== manifest.tunnelClient.executableSha256 ||
    tunnelPayloads.staged.executable.length !== manifest.tunnelClient.executableLength ||
    peExecutableContentSha256(tunnelPayloads.staged.executable) !== manifest.tunnelClient.executableContentSha256 ||
    peExecutableContentSha256(tunnelPayloads.packed.executable, manifest.tunnelClient.executableLength) !== manifest.tunnelClient.executableContentSha256 ||
    Object.values(tunnelPayloads).some(({ licenseBytes }) => licenseBytes === 0) ||
    (tunnelPayloads.packed.executableSha256 !== manifest.tunnelClient.executableSha256 &&
      !isSignedCopyOfStagedPe(tunnelPayloads.staged.executable, tunnelPayloads.packed.executable))) {
  throw new Error(
    `Desktop tunnel-client payload mismatch: ${JSON.stringify(tunnelPayloadReceipts)}`,
  );
}

console.log(
  manifest.solarRuntime?.manifestSha256
    ? `[desktop-solar-runtime] PASS ${JSON.stringify(await verifyStagedSolarRuntime(packedRuntimeRoot, manifest.solarRuntime))}`
    : '[desktop-solar-runtime] not_staged',
);
console.log(
  `[desktop-runtime-tree] PASS renderer_files=${counts[0]} renderer_sha256=${hashes[0]} research_docs=${canonicalResearchDocuments.length} codex_files=${marketplaceCounts[0]} codex_sha256=${marketplaceHashes[0]} tunnel_client=${manifest.tunnelClient.version} tunnel_sha256=${manifest.tunnelClient.executableSha256} runtime_manifest_sha256=${sha256(stagedManifestBytes)}`,
);
