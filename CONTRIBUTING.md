# Contributing

Thanks for helping with `@hum2a/persona5-assets`. This package is **code and `manifest.json` only** — the artwork and models stay behind the licence-gated Worker.

## Hard rules

| Do | Don’t |
| --- | --- |
| Improve docs, API/CLI behaviour, types, CI | Commit licence keys, `.env`, `LICENCE_KEY.txt`, `.dev.vars` |
| Keep examples using the placeholder `p5a_xxx` | Print or log real keys |
| Add filters, dry-run paths, build recipes | Commit images, models, zips, or anything under `assets/` |
| Link related Humza projects with public URLs | Redraw, recreate, or ship character art |

If a change needs a real download to verify, use your own key locally via `P5_ASSETS_KEY` and keep downloaded files out of git (already covered by `.gitignore`).

## Setup

```bash
git clone https://github.com/Hum2a/persona5-assets.git
cd persona5-assets
# no npm install required for the package itself (zero runtime deps)

# Docs site (optional)
cd docs && npm ci && npm run dev
```

## Smoke checks

```bash
node -e "const p5=require('.'); console.log(p5.manifest.count, p5.DEFAULT_BASE_URL)"
node bin/persona5-assets.js list --type art --exact --game "Persona 5" | head
node bin/persona5-assets.js pull /tmp/p5-dry --type art --dry-run --quiet
```

Docs build:

```bash
cd docs && npm ci && npm run build
```

## Docs site

Sources live under `docs/` (VitePress). Deploy target: [personaassets.humza.website](https://personaassets.humza.website). Prefer updating both the root `README.md` and the matching VitePress page when behaviour changes.

Useful pages:

- [Getting started](https://personaassets.humza.website/getting-started)
- [API](https://personaassets.humza.website/api)
- [CLI](https://personaassets.humza.website/cli)
- [Worker](https://personaassets.humza.website/worker)

## Manifest regeneration

`npm run build:manifest` rebuilds `manifest.json` from a **local** `assets/` cache (git-ignored). Only the package owner should publish a new manifest after uploading files to R2.

## Pull requests

1. Branch from `main` (e.g. `cursor/<topic>-…`).
2. Keep the diff focused; update `CHANGELOG.md` under **Unreleased** when user-facing.
3. Ensure CI is green.
4. Never attach asset binaries to the PR.

## Licence

By contributing you agree your changes are covered by the same [LICENSE](./LICENSE) as the rest of the Software.
