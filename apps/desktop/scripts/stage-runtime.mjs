import { createHash } from "node:crypto";
import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateReleaseSliceManifest } from "./release-slice-audit-lib.mjs";
import { duckSourceReceipt, verifyDuckRuntime } from "./openduck-runtime-staging.mjs";
import { resolveCurrentP8qDocumentChain } from "./nhm2-research-document-chain.mjs";
import { verifySolarRuntimeCandidate, stageSolarRuntimeCandidate } from "./solar-runtime-staging-lib.mjs";
import { peExecutableContentSha256 } from "./pe-signature-content.mjs";
import { assertRendererBuildComplete, hashDesktopArtifactTree } from "./renderer-build-receipt.mjs";
import { assertPrivateBuildSourceMatches, capturePrivateBuildSource,
  isPrivateDeveloperBuild } from "./private-build-source.mjs";
import {
  assertNoRequiredCodexRuntimePackage,
  assertProviderNeutralRuntimeTree,
} from "./provider-neutral-runtime-guard-lib.mjs";

const desktopRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const repoRoot = path.resolve(desktopRoot, "..", "..");
const runtimeRoot = path.join(desktopRoot, "runtime");
const solarCandidate = process.env.CASIMIR_SOLAR_RUNTIME_DIR
  ? await verifySolarRuntimeCandidate(process.env.CASIMIR_SOLAR_RUNTIME_DIR,
      process.env.CASIMIR_SOLAR_RUNTIME_MANIFEST_SHA256,
      { releaseMode: process.env.CASIMIR_DESKTOP_RELEASE === '1' })
  : null;
const minecraftFabricLoopbackLifecycleScript =
  "scripts/helix-minecraft-launch-fabric-loopback.ps1";
const minecraftFabricServerLifecycleScript = "scripts/helix-minecraft-start-fabric-server.ps1";
const minecraftHudForegroundScript = "scripts/helix-minecraft-hud-foreground.ps1";

const copies = [
  ["tools/local-music/worker.py", "tools/local-music/worker.py"],
  ["tools/local-music/audio.py", "tools/local-music/audio.py"],
  ["tools/local-music/laptop.py", "tools/local-music/laptop.py"],
  ["tools/local-music/parent.py", "tools/local-music/parent.py"],
  [minecraftFabricServerLifecycleScript, minecraftFabricServerLifecycleScript],
  [minecraftHudForegroundScript, minecraftHudForegroundScript],
  ["dist/public", "dist/public"],
  // The bundled Helix Ask service resolves this contract from its runtime cwd.
  ["server/services/runtime/profiles/499.json", "server/services/runtime/profiles/499.json"],
  ["configs/ideology-verifiers.json", "configs/ideology-verifiers.json"],
  ["docs/ethos/ideology.json", "docs/ethos/ideology.json"],
  [
    minecraftFabricLoopbackLifecycleScript,
    minecraftFabricLoopbackLifecycleScript,
  ],
  [
    ".agents/plugins/marketplace.json",
    "codex-marketplace/.agents/plugins/marketplace.json",
  ],
  [
    "plugins/casimirbot-device-check",
    "codex-marketplace/plugins/casimirbot-device-check",
  ],
];

// Ship only the run-bound NHM2 diagnostic receipts used by the canonical panel
// and read-only MCP projection. The historical campaign tree stays out of the EXE.
const nhm2RunRoot =
  "artifacts/research/full-solve/profile-campaign-runs/stage1_centerline_alpha_0p7000_observer_compatible_source_campaign_screen_v1";
const p8qDocuments = await resolveCurrentP8qDocumentChain(repoRoot);
for (const relative of [
  "docs/research/nhm2-current-status-whitepaper.md",
  "docs/research/nhm2-spherical-boson-star-v2-work-program.md",
  "docs/research/nhm2-p8p-turnaround-published-recovery-v1-result.md",
  ...p8qDocuments,
  "artifacts/research/full-solve/profile-search/nhm2-profile-campaign-frontier-latest.json",
  ...[
    "nhm2-time-dependent-source-campaign.json",
    "nhm2-candidate-metric-profile-spec.json",
    "nhm2-source-component-authority-ledger.json",
    "nhm2-regional-full-tensor-residual.json",
    "nhm2-observer-robust-energy-conditions.json",
    // Frozen inputs for the finite observer grid. No campaign replays or intermediates.
    "nhm2-candidate-tile-effective-full-tensor-source.json",
    "nhm2-regional-support-function-atlas.json",
    "nhm2-qei-worldline-dossier.json",
    "nhm2-lean-campaign-certificate.json",
  ].map((name) => `${nhm2RunRoot}/${name}`),
]) {
  copies.push([relative, relative]);
}

// The exploratory HMI/GONG comparison uses the host's scientific Python stack
// in private previews. Keep its exact script alongside the service's cwd;
// public releases do not acquire this unbundled-runtime dependency.
if (process.env.CASIMIR_DESKTOP_RELEASE !== "1") {
  if (process.env.CASIMIR_PRIVATE_LOCAL_MVP_BUILD === "1") {
    copies.push(["apps/desktop/dist/companion-child-step-sandbox.mjs",
      "scripts/companion-child-step-sandbox.mjs"]);
  }
  copies.push([
    "tools/solar_magnetic_los_diagnostic.py",
    "tools/solar_magnetic_los_diagnostic.py",
  ]);
  // The private Star Watcher observation route may use the owner's installed
  // Python/SunPy stack when no frozen solar runtime candidate was supplied.
  // Keep the scripts required by its capability probe and export together.
  for (const script of ["hek_movie_export.py", "solar_runtime_check.py"]) {
    copies.push([`tools/${script}`, `tools/${script}`]);
  }
}

const tunnelArtifactManifest = JSON.parse(
  await readFile(path.join(desktopRoot, "tunnel-client.v1.json"), "utf8"),
);
const tunnelVendorRoot = path.join(
  desktopRoot,
  "vendor",
  "tunnel-client",
  `v${tunnelArtifactManifest.version}`,
  "windows-amd64",
  "expanded",
);
const tunnelPayloads = [
  [path.join(tunnelVendorRoot, "tunnel-client.exe"), "bin/tunnel-client.exe"],
  [path.join(tunnelVendorRoot, "LICENSE"), "licenses/openai-tunnel-client-LICENSE"],
];

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const assertInsideDesktopRuntime = (candidate) => {
  const resolved = path.resolve(candidate);
  const expectedPrefix = `${path.resolve(runtimeRoot)}${path.sep}`;
  if (!resolved.startsWith(expectedPrefix)) {
    throw new Error(`Refusing to stage outside ${runtimeRoot}`);
  }
  return resolved;
};

const serviceDependencies = JSON.parse(
  await readFile(path.join(desktopRoot, "dist", "service-dependencies.json"), "utf8"),
);
assertNoRequiredCodexRuntimePackage(serviceDependencies.requiredRuntimePackages);
const desktopPackage = JSON.parse(
  await readFile(path.join(desktopRoot, "package.json"), "utf8"),
);
const desktopLockBytes = await readFile(path.join(desktopRoot, "package-lock.json"));
const releaseSliceManifestBytes = await readFile(
  path.join(desktopRoot, "release-slice.v1.json"),
);
validateReleaseSliceManifest(JSON.parse(
  releaseSliceManifestBytes.toString("utf8"),
));
const desktopLock = JSON.parse(desktopLockBytes.toString("utf8"));
const lockedRoot = desktopLock.packages?.[""];

for (const dependency of ["@napi-rs/keyring", "astronomy-engine", "electron-updater", "sharp"]) {
  const declared = desktopPackage.dependencies?.[dependency];
  const locked = lockedRoot?.dependencies?.[dependency];
  const resolved = desktopLock.packages?.[`node_modules/${dependency}`]?.version;
  if (!declared || declared !== locked || declared !== resolved) {
    throw new Error(
      `Desktop dependency closure mismatch for ${dependency}: declared=${declared ?? "missing"} locked=${locked ?? "missing"} resolved=${resolved ?? "missing"}`,
    );
  }
}
for (const [dependency, version] of Object.entries(serviceDependencies.requiredRuntimePackages ?? {})) {
  if (desktopPackage.dependencies?.[dependency] !== version) {
    throw new Error(`Desktop service runtime package ${dependency} is not declared at its required version`);
  }
}

const serviceBytes = await readFile(path.join(desktopRoot, "dist", "service.mjs"));
const serviceSha256 = sha256(serviceBytes);
if (serviceSha256 !== serviceDependencies.serviceSha256) {
  throw new Error("Desktop service hash does not match its dependency manifest");
}

const requiredDataAssets = serviceDependencies.requiredDataAssets;
if (
  !requiredDataAssets ||
  typeof requiredDataAssets !== "object" ||
  Array.isArray(requiredDataAssets)
) {
  throw new Error("Desktop service data-asset manifest is missing");
}
const expectedDataAssets = [
  "data/starsim/solar-product-registry.v1.json",
  "data/starsim/solar-reference-pack.v1.json",
];
if (
  JSON.stringify(Object.keys(requiredDataAssets).sort()) !==
  JSON.stringify(expectedDataAssets)
) {
  throw new Error("Desktop service data-asset allowlist is invalid");
}
for (const relativePath of expectedDataAssets) {
  const sourceBytes = await readFile(path.join(repoRoot, relativePath));
  const packagedBytes = await readFile(
    path.join(desktopRoot, "dist", relativePath),
  );
  const expectedSha256 = requiredDataAssets[relativePath];
  if (
    sha256(sourceBytes) !== expectedSha256 ||
    sha256(packagedBytes) !== expectedSha256
  ) {
    throw new Error(`Desktop service data asset mismatch: ${relativePath}`);
  }
}

const configuredCommit =
  process.env.GIT_COMMIT?.trim() ?? process.env.GITHUB_SHA?.trim();
if (configuredCommit && configuredCommit !== serviceDependencies.sourceCommit) {
  throw new Error(
    `Desktop service source commit ${serviceDependencies.sourceCommit} does not match configured commit ${configuredCommit}`,
  );
}

const rendererReceipt = process.env.CASIMIR_PRIVATE_LOCAL_MVP_BUILD === "1"
  ? await assertRendererBuildComplete(path.join(repoRoot, "dist", "public")) : null;
const privateSource = isPrivateDeveloperBuild() ? await capturePrivateBuildSource(repoRoot) : null;
const duckScripts = await duckSourceReceipt(repoRoot, !!privateSource);
for (const script of duckScripts ?? []) copies.push([script.path, script.path]);
if (privateSource) {
  assertPrivateBuildSourceMatches(rendererReceipt?.privateBuildSource, privateSource, "Renderer");
  assertPrivateBuildSourceMatches(serviceDependencies.privateBuildSource, privateSource,
    "Desktop host and service");
}

await mkdir(desktopRoot, { recursive: true });
assertInsideDesktopRuntime(path.join(runtimeRoot, "sentinel"));
await rm(runtimeRoot, { recursive: true, force: true });
await mkdir(runtimeRoot, { recursive: true });

for (const [sourceRelative, targetRelative] of copies) {
  const source = path.join(repoRoot, sourceRelative);
  const target = assertInsideDesktopRuntime(path.join(runtimeRoot, targetRelative));
  await mkdir(path.dirname(target), { recursive: true });
  // This ignored, user-supplied image has no active client importer. Keep the
  // original in client/public, but do not add its 83 MiB to the desktop EXE.
  const omittedGalaxyMap = path.join(repoRoot, "dist", "public", "galaxymap.png");
  await cp(source, target, {
    recursive: true,
    force: true,
    // Private renderer output may be a verified J: cache junction. Package
    // its files, not a link back to the build machine's cache path.
    dereference: sourceRelative === "dist/public",
    filter: (entry) => path.resolve(entry) !== omittedGalaxyMap,
  });
}

for (const [source, targetRelative] of tunnelPayloads) {
  const target = assertInsideDesktopRuntime(path.join(runtimeRoot, targetRelative));
  const bytes = await readFile(source);
  const expected = targetRelative.startsWith("bin/")
    ? tunnelArtifactManifest.executableSha256
    : tunnelArtifactManifest.licenseSha256;
  if (sha256(bytes) !== expected) {
    throw new Error(`Tunnel-client staged payload mismatch: ${targetRelative}`);
  }
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

if (solarCandidate) await stageSolarRuntimeCandidate(solarCandidate, runtimeRoot);
await verifyDuckRuntime({repoRoot, runtimeRoots:[runtimeRoot],
  privateDeveloper:!!privateSource, receipt:duckScripts});

const providerNeutralRuntimeAudit = await assertProviderNeutralRuntimeTree(
  runtimeRoot,
);

const clientRoot = path.join(runtimeRoot, "dist", "public");
const codexMarketplaceRoot = path.join(runtimeRoot, "codex-marketplace");
const runtimeManifest = {
  schemaVersion: "casimir_desktop_runtime_manifest/2",
  generatedAt: new Date().toISOString(),
  sourceCommit: serviceDependencies.sourceCommit,
  ...(privateSource ? { privateBuildSource: privateSource } : {}),
  ...(duckScripts ? { openDuckSimulatorScripts: duckScripts } : {}),
  serverSha256: serviceSha256,
  clientTreeSha256: (await hashDesktopArtifactTree(clientRoot)).sha256,
  codexMarketplaceTreeSha256: (await hashDesktopArtifactTree(codexMarketplaceRoot)).sha256,
  desktopLockfileSha256: sha256(desktopLockBytes),
  releaseSliceManifestSha256: sha256(releaseSliceManifestBytes),
  minecraftFabricLoopbackLifecycle: {
    path: minecraftFabricLoopbackLifecycleScript,
    sha256: sha256(await readFile(
      path.join(repoRoot, minecraftFabricLoopbackLifecycleScript),
    )),
  },
  minecraftFabricServerLifecycle: {
    path: minecraftFabricServerLifecycleScript,
    sha256: sha256(await readFile(path.join(repoRoot, minecraftFabricServerLifecycleScript))),
  },
  minecraftHudForegroundProbe: {
    path: minecraftHudForegroundScript,
    sha256: sha256(await readFile(path.join(repoRoot, minecraftHudForegroundScript))),
  },
  companionChildSandbox: process.env.CASIMIR_PRIVATE_LOCAL_MVP_BUILD === "1" ? {
    path: "scripts/companion-child-step-sandbox.mjs",
    sha256: sha256(await readFile(path.join(desktopRoot, "dist",
      "companion-child-step-sandbox.mjs"))),
  } : null,
  allowlist: copies.map(([source]) => source),
  tunnelClient: {
    version: tunnelArtifactManifest.version,
    executableSha256: tunnelArtifactManifest.executableSha256,
    executableLength: (await stat(path.join(runtimeRoot, "bin", "tunnel-client.exe"))).size,
    executableContentSha256: peExecutableContentSha256(
      await readFile(path.join(runtimeRoot, "bin", "tunnel-client.exe")),
    ),
    license: tunnelArtifactManifest.license,
  },
  servicePackaging: "app_asar_bundled_service",
  solarRuntime: solarCandidate ? { ...solarCandidate, root: undefined } : {
    available: false, reason: 'not_staged', scienceRunAllowed: false,
  },
  requiredRuntimePackages: serviceDependencies.requiredRuntimePackages,
  requiredDataAssets,
  dependencyClosureStatus: "staged_verified",
  providerNeutralAgentBoundary: {
    bundledAgentRuntime: false,
    requiredAgentRuntimePackage: false,
    codexMarketplaceClassification: "release_required_client_adapter",
    auditedFileCountBeforeManifest: providerNeutralRuntimeAudit.fileCount,
  },
};

await writeFile(
  path.join(runtimeRoot, "runtime-manifest.json"),
  `${JSON.stringify(runtimeManifest, null, 2)}\n`,
  "utf8",
);

console.log(
  `[desktop-stage] staged ${copies.length} allowlisted runtime roots; dependency closure=staged_verified service=${serviceSha256.slice(0, 12)}`,
);
