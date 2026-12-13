# Getting started

`@hum2a/persona5-assets` is a public npm package that ships **code and `manifest.json` only**: no images or models. The manifest lists every Persona 5 artwork and 3D model (names, paths, sizes, image dimensions and SHA-256 checksums). The files themselves live in a private Cloudflare R2 bucket behind the licence-gated Worker at [`p5.humza.website`](https://p5.humza.website/health), and you download them with `pull` using the owner's licence key.

Requirements: **Node.js 18 or newer** (`engines` in `package.json`), because `pull` uses the built-in `fetch`. The package has no runtime dependencies.

## 1. Install

```bash
npm i @hum2a/persona5-assets
```

To try the CLI without adding it to a project:

```bash
npx @hum2a/persona5-assets --help
```

## 2. Set your licence key

Downloads need the licence key. Set it in the `P5_ASSETS_KEY` environment variable so it never appears in your code. Don't commit it, print it in logs or share it. The examples use the placeholder `p5a_xxx`.

| Variable | Meaning |
| --- | --- |
| `P5_ASSETS_KEY` | Licence key, needed to download. Keys start with `p5a_`. **Never commit this.** |
| `P5_ASSETS_URL` | Optional API base URL. Default: `https://p5.humza.website` |
| `P5_ASSETS_DIR` | Optional local cache folder used by `resolve()`, `absolutePath()` and `copy`. It must contain `art/` and `models/`. Default: `assets/` inside the installed package, which isn't shipped on npm. |

PowerShell (current session only):

```powershell
$env:P5_ASSETS_KEY = "p5a_xxx"
```

bash / zsh:

```bash
export P5_ASSETS_KEY=p5a_xxx
```

On Cloudflare Pages or Workers Builds, add `P5_ASSETS_KEY` as an encrypted build variable instead. See [Recipes](/recipes#cloudflare-pages-build).

The CLI also accepts `--key p5a_xxx`, which takes priority over `P5_ASSETS_KEY`. Prefer the environment variable, because a flag can end up in your shell history.

## 3. Download assets with pull

```bash
npx persona5-assets pull ./public/persona5 --type art --game "Persona 5 Royal"
npx persona5-assets pull ./public/persona5 --type model --extract-models
npx persona5-assets pull ./out --character ann --dry-run     # plan only, no key needed
```

Files go to `<dest>/art/...` and `<dest>/models/...`. Each download is checked against the manifest's SHA-256, and files that are already there with a matching checksum are skipped, so running `pull` again is cheap.

From JavaScript:

```js
const { pull } = require('@hum2a/persona5-assets');

const result = await pull({ type: 'art', game: 'Persona 5 Royal' }, './public/persona5');
console.log(result.downloaded, result.skipped, result.failed);
```

Details: [pull() in the API reference](/api#pull), [pull in the CLI reference](/cli#pull), [Worker endpoints](/worker).

## Check it works

These read only the bundled manifest, so they work offline and need no key:

```js
const p5 = require('@hum2a/persona5-assets');
console.log(p5.manifest.count); // number of assets
console.log(p5.list({ type: 'model' }).length);
```

```bash
npx persona5-assets games
```

## Import styles

CommonJS:

```js
const p5 = require('@hum2a/persona5-assets');
const { list, pull } = require('@hum2a/persona5-assets');
```

ES modules / TypeScript:

```ts
import p5, { list, pull, fileUrl, authHeaders } from '@hum2a/persona5-assets';
import type { AssetEntry, AssetFilter, PullOptions, PullResult } from '@hum2a/persona5-assets';
```

The package ships `index.js` (CommonJS), `index.mjs` (ESM re-exports, including a default export) and `index.d.ts` (types).

You can also import the raw manifest file, because `./manifest.json` is listed in the package's `exports`:

```js
import manifest from '@hum2a/persona5-assets/manifest.json' with { type: 'json' };
```

## Next steps

- [JavaScript API](/api): every export
- [list() filter cookbook](/filters): ready-made queries
- [CLI reference](/cli)
- [Worker endpoints](/worker)
- [Recipes](/recipes): downloading assets into web projects and Cloudflare Pages builds
