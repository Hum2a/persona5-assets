# @hum2a/persona5-assets

Manifest, query API and CLI for Humza's Persona 5 asset collection (official artwork plus fan-ripped 3D models).

**This package contains no images or models.** It ships only code and `manifest.json` (names, paths, sizes, image dimensions and SHA-256 checksums). The files themselves live in a private Cloudflare R2 bucket behind a licence-gated API. Downloading them needs the owner's private licence key.

> All artwork and models are (c) ATLUS / SEGA / P-Studio. Personal, non-commercial use only. The licence key is personal: never commit it, print it in logs or share it. See [LICENSE](./LICENSE).

## Install

```bash
npm i @hum2a/persona5-assets
```

Needs Node 18 or later (uses the built-in `fetch`). No runtime dependencies.

## Licence key

Set the key as an environment variable. The CLI and API read it from there, so it never appears in your code:

| Variable | Meaning |
| --- | --- |
| `P5_ASSETS_KEY` | Licence key (required to download). Starts with `p5a_`. |
| `P5_ASSETS_URL` | Optional API base URL. Default: `https://persona5-assets-api.humzab.workers.dev` |
| `P5_ASSETS_DIR` | Optional local cache folder used by `resolve()` and `copy` (must contain `art/` and `models/`). |

PowerShell (current session only):

```powershell
$env:P5_ASSETS_KEY = Get-Content -Raw C:\Users\Humza\Programming\persona5-assets-worker\LICENCE_KEY.txt
```

bash:

```bash
export P5_ASSETS_KEY="$(cat /path/to/LICENCE_KEY.txt)"
```

## CLI

```bash
# Download into a project (keeps art/... and models/... folders)
npx persona5-assets pull public/p5 --game "Persona 5 Royal" --type art
npx persona5-assets pull public/p5 --character joker --category portraits
npx persona5-assets pull assets/models --type model --platform PC --extract-models
npx persona5-assets pull public/p5 --search "key visual" --flat
npx persona5-assets pull public/p5 --type model --dry-run          # show what would download (no key needed)

# Browse the manifest (works offline, no key needed)
npx persona5-assets list --game "Persona 5 Royal" --type art
npx persona5-assets list --character ann --json
npx persona5-assets games | characters | categories
npx persona5-assets info <id>
```

`pull <dest>` options:

| Flag | Meaning |
| --- | --- |
| `--type art\|model`, `--game`, `--character`, `--category`, `--platform`, `--search`, `--exact` | Filters (same as `list`) |
| `--flat` | Put files straight into `<dest>` (name clashes get ` (2)`) |
| `--extract-models` | Unzip each model into `<dest>/models/<game folder>/<model name>/` |
| `--dry-run` | Print the plan only |
| `--key <key>` | Licence key (prefer `P5_ASSETS_KEY`; a flag can end up in shell history) |
| `--url <baseUrl>` | Override the API URL |
| `--concurrency <n>` | Parallel downloads (default 6, max 32) |
| `--quiet` | Only print the summary |

Every download is checked against the manifest's SHA-256. Files already in `<dest>` with a matching checksum are skipped, so re-running `pull` is cheap. Exit codes: `0` ok, `1` some files failed or the key was rejected, `2` no key set.

`copy <dest>` still exists for a local cache (`P5_ASSETS_DIR`, or `assets/` in a local checkout). It fails with a clear message if the files aren't there.

## API

```js
const p5 = require('@hum2a/persona5-assets');
// or: import p5, { list, pull, fileUrl, authHeaders } from '@hum2a/persona5-assets';

// Query the manifest (offline)
const royalArt = p5.list({ type: 'art', game: 'Persona 5 Royal' });
const ann = p5.find(royalArt[0].id);

// Download matching files (reads P5_ASSETS_KEY)
const result = await p5.pull({ type: 'art', character: 'joker' }, 'public/p5', {
  concurrency: 8,
  onProgress: ({ done, total }) => console.log(done + '/' + total),
});
console.log(result.downloaded, result.skipped, result.failed);

// Fetch a single file yourself (server-side only, never in browser code)
const res = await fetch(p5.fileUrl(ann), { headers: p5.authHeaders() });
```

| Export | Description |
| --- | --- |
| `manifest` | The full manifest (`{ name, generatedAt, notice, count, extraFiles, assets }`) |
| `list(filter?)` | Entries matching `{ type, game, character, category, platform, search, exact }` |
| `find(idOrPath)` | One entry by id, `assets/...` path or filename |
| `pull(filter, dest, opts?)` | Download matches. `opts`: `key`, `baseUrl`, `flat`, `extractModels`, `dryRun`, `concurrency`, `retries`, `onProgress`. Returns `{ destDir, total, downloaded, skipped, extracted, extractedFiles, bytes, failed, dryRun }` |
| `fileUrl(idOrEntry, opts?)` | Remote URL of one asset (needs the auth header) |
| `manifestUrl(opts?)`, `fetchManifest(opts?)` | Remote manifest |
| `authHeaders(opts?)` | `{ authorization: 'Bearer <key>' }`, or throws `MissingKeyError` |
| `resolve(idOrPath)` | Absolute path in the local cache. Throws `P5_NOT_LOCAL` with instructions if the file isn't there |
| `absolutePath(entry)`, `hasLocalFile(entry)`, `hasLocalFiles()` | Local cache helpers |
| `assetsDir`, `artDir`, `modelsDir`, `packageDir`, `DEFAULT_BASE_URL` | Paths and constants |

Filter matching is case- and punctuation-insensitive and matches whole words inside a value (`character: 'joker'` matches "Joker (Protagonist)"). Because it matches whole words inside the value, `game: 'Persona 5'` also matches "Persona 5 Royal", "Persona 5 Strikers" and the other titles. Use `exact: true` for strict equality, e.g. `list({ game: 'Persona 5', exact: true })` for the original Persona 5 only (on the CLI: `--game "Persona 5" --exact`).

`find()` and `resolve()` look up a single **file** by id, `assets/...` path or filename. They do not match folders, so `resolve('art/Persona 5/Personas')` fails with `no asset matches`.

## Cloudflare Pages / Workers Builds recipe

The key is only needed at **build time**. The pulled files become normal static assets in your build output.

1. In the Cloudflare dashboard, open the project, then **Settings > Variables and Secrets** (Build variables for Pages, or Build > Variables for Workers Builds). Add `P5_ASSETS_KEY` as an **encrypted** variable for Production and Preview.
2. Make sure the build uses Node 18+ (for example set `NODE_VERSION=20`).
3. Pull before building, in `package.json`:

```json
{
  "scripts": {
    "assets": "persona5-assets pull public/p5 --game \"Persona 5 Royal\" --type art --quiet",
    "build": "npm run assets && vite build"
  }
}
```

4. Add `public/p5/` to `.gitignore` so the files are never committed.
5. Reference them in the app as `/p5/art/Persona 5 Royal/...` (URL-encode spaces).

Limits to keep in mind: Cloudflare Pages and Workers static assets reject single files over 25 MiB, and a deployment can hold up to 20,000 files. Most model zips are under 25 MiB but a few are not, so pull only the models you need (or use `--extract-models`). Note that anything you put in `public/` is served publicly by your site.

## Local development cache

In the original checkout (`C:\Users\Humza\Programming\persona5-assets`), `assets/` is a git-ignored local cache and is excluded from the npm tarball by the `files` allowlist. `npm run build:manifest` regenerates `manifest.json` (including SHA-256) from that cache. After changing files, upload them to the bucket before publishing a new manifest.
