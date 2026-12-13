# Recipes

Browsers can't read files from `node_modules`, and they can't download from the asset Worker ([`p5.humza.website`](https://p5.humza.website/health)) either ([no CORS](/worker#cors)). So web apps download the assets they need at build time into their static folder (`public/`), with [`pull`](/cli#pull).

::: warning Downloaded files are served publicly
Anything `pull` puts in `public/` is deployed with the site and served to anyone who can open it. Only download assets into sites that are private or access-protected. Never commit the downloaded files, and never put `P5_ASSETS_KEY` in browser code or in git.
:::

## Before you start

Install the package and make sure the key is available at build time:

```bash
npm i @hum2a/persona5-assets
```

```powershell
$env:P5_ASSETS_KEY = "p5a_xxx"   # placeholder, not a real key
```

Add the download folder and any key file to `.gitignore`:

```text
# .gitignore
public/persona5/
.env
```

## Vite

```json
{
  "scripts": {
    "pull:assets": "persona5-assets pull ./public/persona5 --type art --game \"Persona 5 Royal\" --quiet",
    "dev": "npm run pull:assets && vite",
    "build": "npm run pull:assets && vite build"
  }
}
```

Use the files by URL. `pull` drops the leading `assets/`, so a file at `assets/art/...` ends up at `/persona5/art/...`. URL-encode spaces:

```html
<img src="/persona5/art/Persona%205%20Royal/Key%20Visuals%20and%20Promo/<filename>.png" alt="" />
```

To get the URL for an entry, build it from its `path`:

```js
import { list } from '@hum2a/persona5-assets';

const urls = list({ type: 'art', category: 'Wallpapers' })
  .map((a) => '/' + a.path.replace(/^assets\//, 'persona5/').split('/').map(encodeURIComponent).join('/'));
```

To choose files in code, call `pull()` from a script:

```js
// scripts/pull-assets.mjs
import { pull } from '@hum2a/persona5-assets';

const r = await pull({ type: 'art', category: 'Portraits', character: 'Ann' }, 'public/persona5');
console.log(r.downloaded, 'downloaded,', r.skipped, 'already up to date');
if (r.failed.length) {
  console.error(r.failed);
  process.exit(1);
}
```

## Next.js

Next.js serves `public/` from the site root too:

```json
{
  "scripts": {
    "pull:assets": "persona5-assets pull ./public/persona5 --type art --category wallpapers --quiet",
    "dev": "npm run pull:assets && next dev",
    "build": "npm run pull:assets && next build"
  }
}
```

```jsx
<img src="/persona5/art/Persona%205/Wallpapers/<filename>.jpg" alt="" />
```

## Astro

```json
{
  "scripts": {
    "pull:assets": "persona5-assets pull ./public/persona5 --type art --game \"Persona 5 Royal\" --category portraits --quiet",
    "dev": "npm run pull:assets && astro dev",
    "build": "npm run pull:assets && astro build"
  }
}
```

## Download models unzipped

Models are stored as zips. `--extract-models` downloads and unzips each one:

```bash
npx persona5-assets pull ./public/persona5 --type model --extract-models
```

Each model ends up in `public/persona5/models/<game folder>/<model name>/`.

## postinstall download

To download automatically whenever dependencies are installed:

```json
{
  "scripts": {
    "postinstall": "persona5-assets pull public/persona5 --type art --game \"Persona 5 Royal\" --quiet"
  }
}
```

`postinstall` needs `P5_ASSETS_KEY` in the environment. Without it, `pull` exits with code 2 and the install fails. If installs should succeed without the key, wrap it in a small script that skips the download when the key isn't set:

```js
// scripts/postinstall.mjs
import { spawnSync } from 'node:child_process';

if (!process.env.P5_ASSETS_KEY) {
  console.warn('[persona5-assets] P5_ASSETS_KEY not set; skipping asset download');
  process.exit(0);
}
const r = spawnSync('persona5-assets', ['pull', 'public/persona5', '--type', 'art', '--quiet'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(r.status ?? 1);
```

## Cloudflare Pages build

The key is only needed at **build time**. The downloaded files become normal static files in the build output.

1. **Add the package** so it's in `package.json` and `package-lock.json`:

```bash
npm i @hum2a/persona5-assets
```

2. **Add the key as a build secret.** In the Cloudflare dashboard, open the Pages project, then **Settings > Variables and Secrets** (Build variables). Add `P5_ASSETS_KEY` as an **encrypted** variable (value: your key, e.g. `p5a_xxx`), for **Production** and for **Preview** if preview builds should include the assets. Only set `P5_ASSETS_URL` if you need a different API URL.

3. **Use Node 18 or newer.** Set the build variable `NODE_VERSION=20` if the project defaults to an older version.

4. **Set the build command:**

```bash
npm ci && npm run build
```

5. **Pull before building**, in `package.json`:

```json
{
  "scripts": {
    "assets": "persona5-assets pull public/persona5 --game \"Persona 5 Royal\" --type art --quiet",
    "build": "npm run assets && vite build"
  }
}
```

   Replace `vite build` with your framework's build command (`next build`, `astro build`, ...), and change the filters to download only what the site uses. `pull` reads `P5_ASSETS_KEY` from the build environment. If the key is missing the build fails with exit code 2, and if it's rejected, with exit code 1.

6. **Keep the output folder** as your framework's normal one (`dist` for Vite and Astro, and so on). The files are inside it under `persona5/`, and the app refers to them as `/persona5/art/Persona 5 Royal/...` (URL-encode spaces).

7. **Don't commit the files.** Add `public/persona5/` to `.gitignore`.

::: danger Limits and public access
- **Public:** anything pulled into `public/` is served publicly by that Pages site, unless you protect the site (for example with Cloudflare Access). The licence key protects the download, not the deployed files.
- **25 MiB per file:** Cloudflare Pages won't host any single file over 25 MiB. One model zip is over that limit: `assets/models/Persona 5 Royal (PC)/Important NPCs_ Palace Rulers - Suguru Kamoshida (Misc).zip` (about 36.7 MiB). Pull only the models you need, or use `--extract-models` so the zip itself isn't deployed.
- **File count:** a Pages deployment can hold up to 20,000 files.
:::

## Preview a download

```bash
npx persona5-assets pull ./public/persona5 --type art --dry-run   # no key needed
```
