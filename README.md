## Desktop startup, room access and Minecraft selection · December 26, 2026

These four files cover host startup, preload calls, the desktop service environment and selection of an open Minecraft world. The host file includes earlier changes to device checks, private review handlers, account setup, stream controls and session handling. Import declarations refer to additional components, including private admission and planning services, that this preview omits.

The [selected files](SOURCE_ADDENDUM_ALPHA111_SELECTION.json) match canonical commit `82707279a27d0799457b2fe00437257eb2a2e40d`. Other files keep their earlier revisions. This is a partial source preview. It cannot build the full product or establish which installer or service is live.

## Runtime staging and Minecraft world selection · December 24, 2026

These [selected revisions](SOURCE_ADDENDUM_ALPHA105_SELECTION.json) match canonical commit `af2d3b3ecfd0f5b79875bb7618bde585885d0c2a`. The inventories below still apply to all other paths. This excerpt omits dependencies including private host services, additional shared modules and runtime assets. It cannot build the product on its own. Source availability does not grant access to a device or prove release acceptance.

## Desktop action timing measurements · December 24, 2026

The [selected files](SOURCE_ADDENDUM_20261224.json) match canonical commit `5ed5386c7df2afde78fed6774aa6d07bdb6b5094`. All other files retain their earlier revisions. This partial source preview omits parts of the application, runtime dependencies and media. It does not establish release approval, hardware safety or live service access.

## Alpha85 release-check correction

The [selected correction](SOURCE_ADDENDUM_ALPHA85_RELEASE_CHECK.json) pins the updated packaged-launch check to canonical commit `a104f8d70299369d331dc20d4af2110ba26590bb`. It accounts for the existing local-music broker while retaining exact listener-count enforcement. Other selected files remain at the frozen inventory below; public installer and live-game acceptance are separate.

## Consolidated .83 source checkpoint

The [frozen selected-source inventory](SOURCE_FREEZE_DESKTOP_ALPHA83.json) pins 187 selected paths to canonical commit `7e5414c4b2eaac794f8cb0a46bfa53570631c68a`, with exact export hashes and any declared transformations or exceptions. Earlier candidate notes below are historical preparation evidence. Existing omitted-dependency and license notices remain in force. This source-only checkpoint does not establish signed-desktop, website, scientific or live-game acceptance.

> A [post-R384 callback reporting follow-up](SOURCE_ADDENDUM_ROOM_CALLBACK_DETAIL_CANDIDATE.json) is included in this unpublished source proposal. It has local test evidence but is not installed in R384.

> Friends session recovery follow-up: the account/Friends addendum records
> the revised broker bytes. A missing or expired Friends session now yields
> the same reconnect refusal for task pickup and acknowledgement as for
> the panel. This source-only revision does not renew consent and has not
> been installed or publicly released.

> Private working-copy proposal â€” not published. Sixteen addenda contain
> one hundred selected desktop source files, including the
> [main-process composition](SOURCE_ADDENDUM_MAIN_CANDIDATE.json).
> This completes the identified changed desktop-code review, not release
> qualification. Runtime assets, shared/server dependencies, final source
> freeze and signed installed acceptance remain separate. This preview is
> not a standalone application or the public signed download.
> Original provenance below applies to unlisted files.

# CasimirBot desktop source preview

This MIT-licensed, source-only snapshot contains 127 selected CasimirBot desktop files: 90 TypeScript host files and four C# native clock-bridge files from private platform commit `2729878dee699a975cd8738d123baa0c341dc1ec`, plus 29 JavaScript/CJS/MJS and four PowerShell packaging/verification files from private platform commit `99507d86eae44d39e3186f0363da0e4273e6f20a`. The [initial inventory](SOURCE_SELECTION.json) and [script addendum inventory](SOURCE_ADDENDUM.json) record each selected file's SHA-256 and byte length.

## What the code shows

- The Electron host's account linking, local session and credential custody, workstation communication, and update integration.
- Local environment package and system-clock supervision, mission activity projections, and MCP tunnel coordination.
- A native Windows clock bridge and isolation helpers.
- Packaging, signing-policy, staged-runtime, update-channel, and binary-verification source scripts.

This code includes access-control and credential-storage implementation. Reading the source does not grant developer privileges, credentials, a live tunnel, or access to hosted services. Server-side account policy remains the authority for protected actions. The packaging scripts require separately provided release settings and signing credentials; none are bundled here.

## Build and integration status

This is **not a standalone desktop application, signed installer, active updater feed, or supported developer SDK**. The 90 initial TypeScript files parsed, and the 29 addendum JavaScript files and four PowerShell files passed syntax parsing. The source still imports shared and server modules, packages, configuration, runtime resources, and release assets not bundled in this preview. No independent build, signing, deployment, or installed behavior is promised.

The host source imports Electron, Zod, and other separately obtained dependencies. The addendum references `@electron/asar`, `esbuild`, `playwright`, `sharp`, and `yaml`, as well as an externally obtained tunnel client. No third-party library or binary is bundled; see [dependency notices](THIRD_PARTY_NOTICES.md). The [environment connector kit](https://github.com/pestypig/casimirbot-environment-connector-kit) is a separate source preview and is not a published dependency package.

## Source boundary and license

The initial 94 files match their committed platform source after CRLF/LF line-ending normalization; their public Git blobs are not byte-identical to the private source-commit blobs. The hashes and byte lengths in `SOURCE_SELECTION.json` identify those public snapshot files. The 33 script addendum files are byte-identical to their named private source-commit blobs, and `SOURCE_ADDENDUM.json` identifies those same bytes. This clean-history snapshot omits platform Git history, local profiles, signing certificates and passwords, private release manifests, runtime binaries, and current in-progress desktop worktree files. The first-party content here is released under the [MIT License](LICENSE). Separately obtained dependencies retain their upstream terms.


## Unpublished R383 release helper reconciliation

The [release helper addendum](SOURCE_ADDENDUM_R383_RELEASE_HELPERS.json) updates six previously selected modules to the reviewed R383 source: private renderer receipts, retained-build status, staged tunnel integrity, and signed installed-package identity checks. Relevant local release contract tests and private runtime verification passed. This remains an unpublished source proposal; it does not establish signed or installed release acceptance.


## Consolidated candidate dependency boundaries

The [current dependency disclosure](DEPENDENCY_BOUNDARIES_CURRENT_CANDIDATE.json) names 9 omitted dependencies referenced by this selected preview. These code, documentation and evidence dependencies are not supplied by this repository; their call sites and tests do not make it a standalone build. This disclosure preserves the existing selected-source boundary and does not remove those capabilities from the separate consolidated desktop/domain candidate. Private package receipts, live account/room authority, research evidence, and public release acceptance remain separate checks. This candidate is not published.
