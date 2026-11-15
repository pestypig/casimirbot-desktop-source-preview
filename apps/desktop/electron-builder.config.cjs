const releaseMode = process.env.CASIMIR_DESKTOP_RELEASE === "1";
const path = require('node:path');
const { assertSolarCandidateNotInPublicRelease } = require('./scripts/solar-runtime-release-guard.cjs');
assertSolarCandidateNotInPublicRelease(path.join(__dirname, 'runtime'), releaseMode);
const { resolveReleaseSigning } = require("./scripts/release-signing-config.cjs");
const releaseSigning = resolveReleaseSigning({ releaseMode });
const { resolveDesktopUpdateChannel } = require("./scripts/desktop-update-channel.cjs");
const desktopUpdateChannel = resolveDesktopUpdateChannel({ releaseMode });

module.exports = {
  appId: "com.casimirbot.desktop",
  productName: "CasimirBot",
  protocols: [
    {
      name: "CasimirBot OAuth callback",
      schemes: ["casimirbot"],
    },
  ],
  asar: true,
  asarUnpack: [
    "node_modules/sharp/**",
    "node_modules/@img/**",
    "node_modules/@napi-rs/keyring-win32-x64-msvc/**",
  ],
  npmRebuild: false,
  files: ["dist/**", "package.json"],
  extraResources: [
    {
      from: "runtime",
      to: "runtime",
      filter: [
        "dist/public/**",
        "server/services/runtime/profiles/499.json",
        "configs/ideology-verifiers.json",
        "docs/research/nhm2-current-status-whitepaper.md",
        "docs/research/nhm2-spherical-boson-star-v2-work-program.md",
        "docs/research/nhm2-p8p-turnaround-published-recovery-v1-result.md",
        "docs/research/nhm2-p8q-local-development-v*.md",
        "artifacts/research/full-solve/profile-search/nhm2-profile-campaign-frontier-latest.json",
        "artifacts/research/full-solve/profile-campaign-runs/stage1_centerline_alpha_0p7000_observer_compatible_source_campaign_screen_v1/*.json",
        "docs/ethos/ideology.json",
        "tools/solar_magnetic_los_diagnostic.py",
        "tools/hek_movie_export.py",
        "tools/solar_runtime_check.py",
        "tools/local-music/worker.py",
        "tools/local-music/audio.py",
        "tools/local-music/laptop.py",
        "tools/local-music/parent.py",
        "scripts/helix-minecraft-launch-fabric-loopback.ps1",
        "scripts/helix-minecraft-start-fabric-server.ps1",
        "scripts/helix-minecraft-hud-foreground.ps1",
        "scripts/companion-child-step-sandbox.mjs",
        "codex-marketplace/**",
        "bin/tunnel-client.exe",
        "bin/solar-exporter/**",
        "licenses/solar-runtime/**",
        "licenses/openai-tunnel-client-LICENSE",
        "runtime-manifest.json",
      ],
    },
  ],
  directories: { output: "release" },
  // Release builds use a separately provisioned HTTPS binary channel. Local
  // packs carry no updater feed and cannot opt themselves into updates.
  publish: desktopUpdateChannel.publish,
  win: {
    target: ["nsis"],
    icon: "dist/icon.ico",
    artifactName: "CasimirBot-${version}-${arch}-setup.${ext}",
    forceCodeSigning: releaseMode,
    verifyUpdateCodeSignature: true,
    ...releaseSigning.electronBuilderWin,
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    include: "scripts/nsis-launch-installed-app.nsh",
  },
};
