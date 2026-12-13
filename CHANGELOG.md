# Changelog

All notable changes to `@hum2a/persona5-assets` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project aims to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Documentation polish: README hero/badges, CONTRIBUTING, docs Worker URL → `https://p5.humza.website`.
- Default API base URL (`DEFAULT_BASE_URL`) set to `https://p5.humza.website` (Workers.dev host remains a working alias).

## [2.0.0] — 2026-12-12

### Added

- Code-only npm package: `manifest.json`, JavaScript/TypeScript API, and `persona5-assets` CLI.
- `pull` downloads from the licence-gated Worker with SHA-256 verification, concurrency, retries, `--flat`, `--extract-models`, and `--dry-run`.
- Offline `list` / `find` / `games` / `characters` / `categories` / `info` against the bundled manifest.
- VitePress docs site at [personaassets.humza.website](https://personaassets.humza.website).

### Changed

- **Breaking vs any local v1 layout:** asset binaries are no longer published on npm; use `P5_ASSETS_KEY` + `pull`.

[Unreleased]: https://github.com/Hum2a/persona5-assets/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/Hum2a/persona5-assets/releases/tag/v2.0.0
