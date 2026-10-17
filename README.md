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
