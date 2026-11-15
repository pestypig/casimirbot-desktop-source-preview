# Dependency notices

This source-only snapshot does not vendor third-party library or binary code. Its host imports include Electron, `electron-updater`, Zod, `marked`, KaTeX, Node built-ins, and the separately published CasimirBot environment connector-kit source. The script addendum references `@electron/asar`, `esbuild`, `playwright`, `sharp`, and `yaml`; one preparation script names an externally obtained OpenAI tunnel client release. Review each separately obtained dependency and its upstream license and service terms when integrating this source. The `electron-builder` configuration and release scripts do not bundle an installer, signing certificate, or updater feed.

The personal MCP source addendum imports `@napi-rs/keyring` (canonical dependency version 2.1.1, MIT; upstream https://github.com/Brooooooklyn/keyring-node). Obtain and review that dependency separately. No native keyring binary or credential record is included in this source proposal.

Local music adapter source refers to separately obtained ACE-Step 1.5, Demucs, Python, PyTorch/torchao and FFmpeg installations and model files. None of those runtimes, model weights, input recordings or generated audio are included here. Their licenses and model terms remain separate from the MIT license for this adapter source; this proposal does not redistribute or qualify those external artifacts.
