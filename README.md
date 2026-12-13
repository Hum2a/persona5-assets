<div align="center">

# `@hum2a/persona5-assets`

**Manifest · Query API · CLI** for Humza’s private Persona 5 asset vault

[![npm version](https://img.shields.io/npm/v/%40hum2a%2Fpersona5-assets?style=flat-square&color=c8102e)](https://www.npmjs.com/package/@hum2a/persona5-assets)
[![Node.js](https://img.shields.io/node/v/%40hum2a%2Fpersona5-assets?style=flat-square)](https://www.npmjs.com/package/@hum2a/persona5-assets)
[![CI](https://img.shields.io/github/actions/workflow/status/Hum2a/persona5-assets/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Hum2a/persona5-assets/actions/workflows/ci.yml)
[![Docs](https://img.shields.io/badge/docs-personaassets.humza.website-111111?style=flat-square)](https://personaassets.humza.website)
[![API](https://img.shields.io/badge/API-p5.humza.website-c8102e?style=flat-square)](https://p5.humza.website/health)
[![Licence](https://img.shields.io/badge/licence-proprietary-111111?style=flat-square)](./LICENSE)

Code + `manifest.json` only — **no images, models or zips ship in this package.**  
Downloads go through the licence-gated Worker at [`p5.humza.website`](https://p5.humza.website/health).

[Docs](https://personaassets.humza.website) ·
[Getting started](https://personaassets.humza.website/getting-started) ·
[API reference](https://personaassets.humza.website/api) ·
[CLI](https://personaassets.humza.website/cli) ·
[Worker](https://personaassets.humza.website/worker) ·
[npm](https://www.npmjs.com/package/@hum2a/persona5-assets)

</div>

---

## 🎯 What & why

| | |
| --- | --- |
| **What** | A Node 18+ npm package with a typed query API and `persona5-assets` CLI over a **1,418-entry** manifest (art + 3D model metadata). |
| **Why** | Keep copyrighted Persona 5 files out of git/npm. Browse offline; pull only what you need at build time with a personal licence key. |
| **Not included** | Artwork, 3D models, zip archives, or any binary assets. |

> All artwork and models are © ATLUS / SEGA / P-Studio. Personal, non-commercial use only. The licence key is personal — never commit it, print it in logs, or share it. See [LICENSE](./LICENSE).

---

## 📦 Install

```bash
npm i @hum2a/persona5-assets
```

Needs **Node 18+** (built-in `fetch`). Zero runtime dependencies.

```bash
npx persona5-assets --help
npx persona5-assets --version
```

---

## 🔑 Licence key setup

Set the key in the environment so it never appears in source:

| Variable | Required | Meaning |
| --- | --- | --- |
| `P5_ASSETS_KEY` | for downloads | Licence key (starts with `p5a_`). **Never commit this.** |
| `P5_ASSETS_URL` | optional | API base URL. Default: `https://p5.humza.website` |
| `P5_ASSETS_DIR` | optional | Local cache root for `resolve()` / `copy` (must contain `art/` and `models/`). |

<details>
<summary><strong>bash / zsh</strong></summary>

```bash
export P5_ASSETS_KEY="$(cat /path/to/LICENCE_KEY.txt)"
# or, for a single command:
P5_ASSETS_KEY=p5a_xxx npx persona5-assets pull ./public/p5 --type art --dry-run
```

</details>

<details>
<summary><strong>PowerShell (current session)</strong></summary>

```powershell
$env:P5_ASSETS_KEY = Get-Content -Raw $HOME\path\to\LICENCE_KEY.txt
```

</details>

<details>
<summary><strong>Cloudflare Pages / Workers Builds</strong></summary>

Add `P5_ASSETS_KEY` as an **encrypted** build variable (Production + Preview). Prefer the env var over `--key` so the key never lands in shell history. Full walkthrough: [Recipes → Cloudflare Pages](https://personaassets.humza.website/recipes#cloudflare-pages-build).

</details>

> `p5a_xxx` in examples is a **placeholder**, not a real key.

---

## ⚡ Quick start

```bash
# Plan a download (no key needed)
npx persona5-assets pull public/p5 --game "Persona 5 Royal" --type art --dry-run

# Download into a project (needs P5_ASSETS_KEY)
npx persona5-assets pull public/p5 --game "Persona 5 Royal" --type art
npx persona5-assets pull public/p5 --character joker --category portraits
npx persona5-assets pull assets/models --type model --platform PC --extract-models
```

```js
const p5 = require('@hum2a/persona5-assets');
// or: import p5, { list, pull, fileUrl, authHeaders } from '@hum2a/persona5-assets';

const royalArt = p5.list({ type: 'art', game: 'Persona 5 Royal' });
const result = await p5.pull({ type: 'art', character: 'joker' }, 'public/p5', {
  concurrency: 8,
  onProgress: ({ done, total }) => console.log(`${done}/${total}`),
});
console.log(result.downloaded, result.skipped, result.failed);
```

Every download is SHA-256-checked against the manifest. Matching files already on disk are skipped, so re-running `pull` is cheap.

---

## 🖥️ CLI reference

```text
persona5-assets list  [filters] [--json] [--paths]
persona5-assets pull  <dest> [filters] [--flat] [--extract-models] [--dry-run]
                      [--concurrency <n>] [--quiet] [--key <key>] [--url <baseUrl>]
persona5-assets copy  <dest> [filters] …   # local cache only
persona5-assets info  <id|path|filename>
persona5-assets games | characters | categories
```

| Flag / command | Meaning |
| --- | --- |
| `--type art\|model`, `--game`, `--character`, `--category`, `--platform`, `--search`, `--exact` | Same filters as `list()` |
| `--flat` | Files go straight into `<dest>` (name clashes get ` (2)`) |
| `--extract-models` | Unzip models into `<dest>/models/<game>/<name>/` |
| `--dry-run` | Print the plan only (no key) |
| `--concurrency <n>` | Parallel downloads (default 6, max 32) |
| `--quiet` | Summary only |
| Exit `0` / `1` / `2` | OK · failures / bad key · missing key |

Browse offline (no key):

```bash
npx persona5-assets list --game "Persona 5 Royal" --type art
npx persona5-assets list --character ann --json
npx persona5-assets games
npx persona5-assets info <id>
```

Full flag list: **[CLI docs](https://personaassets.humza.website/cli)**.

---

## 📚 JavaScript API

| Export | Description |
| --- | --- |
| `manifest` | Bundled `{ name, generatedAt, notice, count, extraFiles, assets }` |
| `list(filter?)` | Entries matching `{ type, game, character, category, platform, search, exact }` |
| `find(idOrPath)` | One entry by id, `assets/...` path, or filename |
| `pull(filter, dest, opts?)` | Download matches; returns `{ downloaded, skipped, failed, … }` |
| `fileUrl(idOrEntry, opts?)` | Remote URL (fetch with `authHeaders()` — **server-side only**) |
| `manifestUrl(opts?)` / `fetchManifest(opts?)` | Remote manifest |
| `authHeaders(opts?)` | `{ authorization: 'Bearer <key>' }` or throws `MissingKeyError` |
| `resolve(idOrPath)` | Absolute path in local cache (`P5_NOT_LOCAL` if missing) |
| `absolutePath` / `hasLocalFile` / `hasLocalFiles` | Local cache helpers |
| `assetsDir`, `artDir`, `modelsDir`, `packageDir`, `DEFAULT_BASE_URL` | Paths & constants |

<details>
<summary><strong>Filter matching notes</strong></summary>

Matching is case- and punctuation-insensitive and uses whole words inside a value (`character: 'joker'` matches “Joker (Protagonist)”). Because of that, `game: 'Persona 5'` also matches Royal, Strikers, and other titles. Use `exact: true` (CLI: `--exact`) for strict equality.

`find()` / `resolve()` look up a **file**, not a folder.

</details>

Typed signatures & examples: **[API reference](https://personaassets.humza.website/api)** · filter cookbook: **[Filters](https://personaassets.humza.website/filters)**.

---

## 🧭 Docs & API explorer

| Resource | URL |
| --- | --- |
| Docs home | [personaassets.humza.website](https://personaassets.humza.website) |
| Getting started | [/getting-started](https://personaassets.humza.website/getting-started) |
| JavaScript API explorer | [/api](https://personaassets.humza.website/api) |
| CLI reference | [/cli](https://personaassets.humza.website/cli) |
| Worker HTTP API | [/worker](https://personaassets.humza.website/worker) · live health: [p5.humza.website/health](https://p5.humza.website/health) |
| Manifest schema & values | [/manifest](https://personaassets.humza.website/manifest) · [/values](https://personaassets.humza.website/values) |
| Build recipes (Vite / Next / Astro / CF Pages) | [/recipes](https://personaassets.humza.website/recipes) |

Default Worker base URL: `https://p5.humza.website` (override with `P5_ASSETS_URL`).

---

## 🔗 Related projects

| Project | Link |
| --- | --- |
| Motion specimen playground | [playground.humza.website](https://playground.humza.website) · [Hum2a/playground](https://github.com/Hum2a/playground) |
| One More! — P5-style battle sim | [one-more.humza.website](https://one-more.humza.website) · [Hum2a/one-more](https://github.com/Hum2a/one-more) |
| Take Your Day — Persona-inspired habits | [take-your-day.humza.website](https://take-your-day.humza.website) · [Hum2a/take-your-day](https://github.com/Hum2a/take-your-day) |
| Humza’s site | [humza.website](https://humza.website) |

---

## 🤝 Contributing

See **[CONTRIBUTING.md](./CONTRIBUTING.md)**. Short version:

- Docs and code PRs welcome; never commit licence keys, `.env`, asset images, models, or zips.
- Don’t recreate or redraw characters — this package is metadata + download plumbing only.
- Run the smoke checks in CI locally: `node -e "require('.')"` and a `--dry-run` pull.

---

## 📄 Licence

Proprietary — see [LICENSE](./LICENSE). Source may be used only with a valid personal licence key from Humza Butt. Asset files remain © ATLUS / SEGA / P-Studio and are for personal, non-commercial use only.
