# CasimirBot desktop host source preview

This MIT-licensed source-only snapshot contains 90 TypeScript desktop-host files and four C# native clock bridge files selected from private CasimirBot platform commit `2729878dee699a975cd8738d123baa0c341dc1ec`. The [exact inventory](SOURCE_SELECTION.json) records every file's SHA-256 and byte length.

## What the code shows

- The Electron host's account linking, local session and credential custody, workstation communication, and update integration.
- Local environment package and system-clock supervision, mission activity projections, and MCP tunnel coordination.
- A native Windows clock bridge and isolation helpers.

This code includes access-control and credential-storage implementation. Reading the source does not grant developer privileges, credentials, a live tunnel, or access to hosted services. Server-side account policy remains the authority for protected actions.

## Build and integration status

This is **not a standalone desktop application, installer, or supported developer SDK**. All 90 selected TypeScript files parse, and a bounded secret scan found no match, but the committed desktop source imports 78 files from the separate [public shared-source preview](https://github.com/pestypig/casimirbot-shared-source-preview), 12 shared modules outside that preview, and one private server identity module. It also needs platform packaging, resources, and configuration not included here. No independent build or installed behavior is promised by this snapshot.

The source imports Electron, Zod, and other separately obtained dependencies. No third-party library source is bundled; see [dependency notices](THIRD_PARTY_NOTICES.md). The [environment connector kit](https://github.com/pestypig/casimirbot-environment-connector-kit) is a separate source preview and is not a published dependency package.

## Source boundary and license

The selected files match the committed platform source after CRLF/LF line-ending normalization; the public Git blobs are not byte-identical to the source-commit Git blobs. The SHA-256 hashes and byte lengths in `SOURCE_SELECTION.json` identify the public snapshot files. This clean-history snapshot omits private release scripts/configuration, platform Git history, binaries, local profiles, runtime data, and the current in-progress desktop worktree. The first-party content here is released under the [MIT License](LICENSE). Separately obtained dependencies retain their upstream terms.
