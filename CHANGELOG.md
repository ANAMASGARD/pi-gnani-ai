# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 0.1.1 - 2026-12-22

### Changed

- Lead with the Pi installation command and explain how to sign in, select Evon and recover from a plain npm install.

## [0.1.0] - 2026-12-21

### Added

- Transcribe short recordings with Prisma v2.5 and v3.0 through `gnani_transcribe`.
- Generate WAV and MP3 files with Timbre v2.5 and v3.0 through `gnani_speak`.
- Initial Gnani AI provider for Pi Coding Agent.
- Evon v3.5 model registration with OpenAI-compatible completions API.
- Map Pi thinking levels to Evon reasoning budgets and verify streamed answers and tool calls in live tests.
- API key authentication via `GNANI_API_KEY` and `/login gnani`.
- Streaming, reasoning (thinking), and tool calling support.
- TypeScript sources with compiled ESM output and declaration files.
- Vitest unit tests and optional live API integration tests.
- GitHub Actions CI across Node.js 22, 24, and 26 with pinned and latest Pi dependencies.

[0.1.0]: https://github.com/ANAMASGARD/pi-gnani-ai/releases/tag/v0.1.0