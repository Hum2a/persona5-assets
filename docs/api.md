# JavaScript API

All exports come from the package root, `@hum2a/persona5-assets`. Remote calls default to [`https://p5.humza.website`](https://p5.humza.website/health). The examples use CommonJS; the same names work as named ESM imports.

```js
const p5 = require('@hum2a/persona5-assets');
// or
import p5, { list, find, pull, fileUrl, authHeaders, manifest } from '@hum2a/persona5-assets';
```

The package ships code and the manifest only. Querying the manifest works offline with no key. Downloading files needs the licence key ([Getting started](/getting-started#2-set-your-licence-key)).

## Overview

| Export | Signature | Returns |
| --- | --- | --- |
| [`manifest`](#manifest) | `manifest` | `Manifest`: the bundled, parsed `manifest.json` |
| [`list()`](#list) | `list(filter?)` | `AssetEntry[]` |
| [`find()`](#find) | `find(idOrRelPath)` | `AssetEntry \| undefined` |
| [`pull()`](#pull) | `pull(filter, dest, opts?)` | `Promise<PullResult>` |
| [`fileUrl()`](#fileurl) | `fileUrl(idOrEntry, opts?)` | `string`: remote URL of one asset |
| [`manifestUrl()`](#manifesturl) | `manifestUrl(opts?)` | `string`: remote URL of the manifest |
| [`authHeaders()`](#authheaders) | `authHeaders(opts?)` | `{ authorization: 'Bearer <key>' }` |
| [`fetchManifest()`](#fetchmanifest) | `fetchManifest(opts?)` | `Promise<Manifest>` from the remote store |
| [`resolve()`](#resolve) | `resolve(idOrRelPath)` | `string`: absolute path in the local cache |
| [`absolutePath()`](#absolutepath) | `absolutePath(entry)` | `string`: local cache path, even if the file isn't there |
| [`hasLocalFile()`](#haslocalfile) | `hasLocalFile(entry)` | `boolean` |
| [`hasLocalFiles()`](#haslocalfiles) | `hasLocalFiles()` | `boolean` |
| [`assetsDir`](#assetsdir-artdir-modelsdir-packagedir), [`artDir`](#assetsdir-artdir-modelsdir-packagedir), [`modelsDir`](#assetsdir-artdir-modelsdir-packagedir), [`packageDir`](#assetsdir-artdir-modelsdir-packagedir) | | `string` paths |
| [`DEFAULT_BASE_URL`](#default-base-url) | | `string` |
| [`MissingKeyError`](#missingkeyerror) | | error class, `code: 'P5_NO_KEY'` |
| [default](#default-export) | `import p5 from ...` | object with all of the above |

## Common options: RemoteOptions

Several remote functions take an optional `opts` object:

```ts
export interface RemoteOptions {
  /** Licence key. Defaults to process.env.P5_ASSETS_KEY. */
  key?: string;
  /** Asset API base URL. Defaults to process.env.P5_ASSETS_URL, then DEFAULT_BASE_URL. */
  baseUrl?: string;
}
```

The base URL always has trailing slashes removed.

## manifest

```ts
export declare const manifest: Manifest;
```

The bundled `manifest.json`, read once when the module loads. See [Manifest schema](/manifest).

```js
const p5 = require('@hum2a/persona5-assets');

console.log(p5.manifest.name);        // '@hum2a/persona5-assets'
console.log(p5.manifest.count);       // number of assets
console.log(p5.manifest.generatedAt); // ISO timestamp of the last manifest build
```

## list()

```ts
export declare function list(filter?: AssetFilter): AssetEntry[];
```

Returns the manifest entries that match every filter you pass. With no filter (or `{}`) it returns all entries, in manifest order.

```ts
interface AssetFilter {
  type?: AssetType | string;
  game?: string;
  character?: string;
  category?: string;
  platform?: string;
  /** Free-text search across id, filename, game, category, character. */
  search?: string;
  /** Require exact (case/punctuation-insensitive) equality for game/character/category/platform. */
  exact?: boolean;
}
```

```js
const p5 = require('@hum2a/persona5-assets');

const royalPortraits = p5.list({ type: 'art', game: 'Persona 5 Royal', category: 'Portraits' });
const ann = p5.list({ character: 'Ann' });
```

How matching works:

- **`type`** must equal `'art'` or `'model'` after normalisation. It is always exact.
- **`game`, `category`, `platform`** match when the normalised filter equals the value, or appears inside it as whole words.
- **`character`** matches the same way against the `character` field, **or** against the `filename`.
- **`exact: true`** switches `game`, `character`, `category` and `platform` to exact (normalised) equality, and stops `character` from also checking the filename.
- **`search`** is a plain substring test on the normalised id, filename, game, category and character joined together.
- Normalising lowercases the text and replaces every run of non-alphanumeric characters with a single space.
- `game: 'Persona 5'` also matches "Persona 5 Royal", "Persona 5 Strikers" and the other titles. Use `{ game: 'Persona 5', exact: true }` for the original game only.

More examples: [filter cookbook](/filters).

## find()

```ts
export declare function find(idOrRelPath: string): AssetEntry | undefined;
```

Looks up one entry and returns it, or `undefined` if nothing matches (also for an empty argument). It tries, in order:

1. **`id`**: exact, case-sensitive.
2. **`path`**: the manifest path, e.g. `'assets/models/Persona 5 (PS4)/Locations - Cafe Leblanc.zip'`. Backslashes become `/`, a leading `./` or `/` is removed, and `assets/` is added if missing. Falls back to a case-insensitive comparison.
3. **`filename`**: exact, case-sensitive.

It matches whole files only, not folders.

```js
const p5 = require('@hum2a/persona5-assets');

const byId = p5.find('models-persona-5-ps4-locations-cafe-leblanc');
const byPath = p5.find('models/Persona 5 (PS4)/Locations - Cafe Leblanc.zip');
const byFile = p5.find('Locations - Cafe Leblanc.zip');
```

## pull()

```ts
/** Download matching assets from the private store into dest (<dest>/art/..., <dest>/models/...). Verifies sha256 and skips files that already match. */
export declare function pull(filter: AssetFilter | undefined, dest: string, opts?: PullOptions): Promise<PullResult>;
```

Downloads every asset that matches `filter` (same matching as [`list()`](#list)) from the private store into `dest`. `dest` is resolved relative to `process.cwd()`. Pass `{}` or `undefined` as the filter to download everything.

```ts
export interface PullOptions extends RemoteOptions {
  /** Put files directly in dest (name clashes get " (2)" suffixes). */
  flat?: boolean;
  /** Unzip models into <dest>/models/<game folder>/<model name>/ instead of saving the zip. */
  extractModels?: boolean;
  /** Plan only; nothing is downloaded and no key is needed. */
  dryRun?: boolean;
  /** Parallel downloads (1-32, default 6). */
  concurrency?: number;
  /** Retries per file for network errors, 429 and 5xx (default 4). */
  retries?: number;
  onProgress?: (p: PullProgress) => void;
}

export interface PullProgress {
  entry: AssetEntry;
  status: 'downloaded' | 'skipped' | 'extracted' | 'failed';
  done: number;
  total: number;
}

export interface PullResult {
  destDir: string;
  total: number;
  downloaded: number;
  skipped: number;
  extracted: number;
  extractedFiles: number;
  bytes: number;
  failed: { path: string; error: string }[];
  dryRun: boolean;
  /** Only for dryRun. */
  planned?: { path: string; to: string }[];
}
```

```js
const { pull } = require('@hum2a/persona5-assets');

// key from P5_ASSETS_KEY
const result = await pull({ type: 'art', character: 'joker' }, 'public/p5', {
  concurrency: 8,
  onProgress: ({ done, total }) => console.log(done + '/' + total),
});
console.log(result.downloaded, result.skipped, result.failed);

// key passed explicitly (placeholder, not a real key)
await pull({ type: 'model', platform: 'Vita' }, './downloads', { key: 'p5a_xxx' });
```

Behaviour:

- **Layout:** `<dest>/art/...` and `<dest>/models/...` (the manifest path without `assets/`). With `flat: true`, files go straight into `dest`; clashing names get ` (2)`, ` (3)` suffixes, chosen deterministically so a re-run finds the same names.
- **`extractModels: true`:** each matching model is downloaded to a temp zip, unzipped into `<dest>/models/<game folder>/<model name>/` (or `<dest>/<model name>/` with `flat`), and the temp zip is deleted. A marker file `.persona5-assets.sha256` is written in the extracted folder, and the model is skipped next time if the marker matches. Art is downloaded normally.
- **Verification:** each download goes to a temp `.part` file, and its size and SHA-256 are compared with the manifest. Only then is it renamed into place. A mismatch counts as a failed attempt and is retried.
- **Skipping:** a file already at the destination with the same size and SHA-256 is skipped (`skipped` in the result).
- **Retries:** network errors, HTTP 429 and 5xx are retried up to `retries` times (default 4), with exponential backoff (up to 30 s) and honouring `Retry-After`. Other non-OK responses (such as 404) fail that file straight away.
- **Key:** `opts.key`, otherwise `P5_ASSETS_KEY`. With no key, `pull()` rejects with [`MissingKeyError`](#missingkeyerror) (`code: 'P5_NO_KEY'`). If the key is rejected (HTTP 401), it rejects with an error whose `code` is `'P5_BAD_KEY'`, and stops the other downloads.
- **Failures:** other failed files don't stop the run. They are listed in `result.failed` as `{ path, error }`, and `pull()` still resolves. Check `result.failed.length`.
- **`dryRun: true`:** returns `{ dryRun: true, total, planned: [{ path, to }] }` without downloading, and needs no key.
- **No destination:** rejects with `persona5-assets: pull needs a destination folder`.
- **`bytes`** counts bytes downloaded in this run (skipped files aren't counted).

Handle errors:

```js
const p5 = require('@hum2a/persona5-assets');

try {
  const r = await p5.pull({ type: 'art' }, 'public/p5');
  if (r.failed.length) console.error('Failed:', r.failed);
} catch (err) {
  if (err.code === 'P5_NO_KEY') console.error('Set P5_ASSETS_KEY');
  else if (err.code === 'P5_BAD_KEY') console.error('The licence key was rejected');
  else throw err;
}
```

Plan without downloading:

```js
const p5 = require('@hum2a/persona5-assets');

const plan = await p5.pull({ type: 'model', game: 'Tactica' }, 'public/p5', { dryRun: true });
console.table(plan.planned);
```

## fileUrl()

```ts
/** Remote URL for an asset id, path, or entry. Fetch it with authHeaders(). */
export declare function fileUrl(idOrEntry: string | AssetEntry, opts?: RemoteOptions): string;
```

Returns `<baseUrl>/v1/file/<path>` for an asset, with each path segment URL-encoded. A string is looked up with [`find()`](#find) (id, manifest path or filename); if nothing matches, it throws `persona5-assets: no asset matches "..."`. Fetching the URL needs the auth header. No request is made by `fileUrl()` itself.

```js
const p5 = require('@hum2a/persona5-assets');

const entry = p5.list({ type: 'art', category: 'Wallpapers' })[0];
const res = await fetch(p5.fileUrl(entry), { headers: p5.authHeaders() });
const bytes = Buffer.from(await res.arrayBuffer());
```

Only do this in server-side or build code. The Worker sends no CORS headers, so browsers can't fetch it (see [Worker endpoints](/worker#cors)).

## manifestUrl()

```ts
export declare function manifestUrl(opts?: RemoteOptions): string;
```

Returns `<baseUrl>/v1/manifest`.

```js
const p5 = require('@hum2a/persona5-assets');
console.log(p5.manifestUrl()); // https://p5.humza.website/v1/manifest
```

## authHeaders()

```ts
/** { authorization: "Bearer <key>" }. Throws MissingKeyError if there is no key. */
export declare function authHeaders(opts?: RemoteOptions): { authorization: string };
```

The key is `opts.key` if given, otherwise `P5_ASSETS_KEY` (trimmed). Throws [`MissingKeyError`](#missingkeyerror) if there is none.

```js
const p5 = require('@hum2a/persona5-assets');

const headers = p5.authHeaders(); // { authorization: 'Bearer p5a_...' }
```

## fetchManifest()

```ts
/** Fetch the manifest from the remote store. */
export declare function fetchManifest(opts?: RemoteOptions): Promise<Manifest>;
```

Downloads and parses the manifest stored in the bucket. Needs the key. Throws on 401 (`the licence key was rejected (401)`) or any other non-OK status. The bundled [`manifest`](#manifest) is normally what you want; this is useful to check whether the store has a newer manifest.

```js
const p5 = require('@hum2a/persona5-assets');

const remote = await p5.fetchManifest();
console.log(remote.generatedAt === p5.manifest.generatedAt);
```

## resolve()

```ts
/** Absolute local path for an asset id, manifest path, or filename. Throws if unknown, or (code "P5_NOT_LOCAL") if the file isn't in the local cache. */
export declare function resolve(idOrRelPath: string): string;
```

Same lookup as [`find()`](#find), returning the absolute path in the **local cache** (`P5_ASSETS_DIR`, or `assets/` inside the package). 

- If nothing matches, it throws `persona5-assets: no asset matches "..."`.
- If the entry exists but the file isn't in the local cache, it throws an error with `code: 'P5_NOT_LOCAL'` that tells you to use `pull`. The npm package doesn't include the asset files, so without a local cache this always happens.

It matches files only, not folders.

```js
const p5 = require('@hum2a/persona5-assets');

try {
  const file = p5.resolve('models-persona-5-ps4-locations-cafe-leblanc');
  console.log(file);
} catch (err) {
  if (err.code === 'P5_NOT_LOCAL') console.log('Not downloaded locally; use pull()');
  else throw err;
}
```

## absolutePath()

```ts
export declare function absolutePath(entry: AssetEntry): string;
```

Where the entry **would** live in the local cache, whether or not the file exists. It doesn't check or throw.

```js
const p5 = require('@hum2a/persona5-assets');

for (const entry of p5.list({ type: 'model', platform: 'Vita' })) {
  console.log(p5.absolutePath(entry), p5.hasLocalFile(entry));
}
```

## hasLocalFile()

```ts
export declare function hasLocalFile(entry: AssetEntry): boolean;
```

`true` if the entry's file exists in the local cache.

```js
const p5 = require('@hum2a/persona5-assets');
const missing = p5.manifest.assets.filter((a) => !p5.hasLocalFile(a));
```

## hasLocalFiles()

```ts
export declare function hasLocalFiles(): boolean;
```

`true` if the local cache folder (`assetsDir`) exists.

```js
const p5 = require('@hum2a/persona5-assets');
if (!p5.hasLocalFiles()) console.log('No local cache; downloads go through pull()');
```

## assetsDir, artDir, modelsDir, packageDir

```ts
/** Local asset cache folder (P5_ASSETS_DIR, or <package>/assets). Not shipped on npm. */
export declare const assetsDir: string;
export declare const packageDir: string;
export declare const artDir: string;
export declare const modelsDir: string;
```

- `assetsDir`: the local cache folder, `P5_ASSETS_DIR` resolved to an absolute path if set, otherwise `<package>/assets`. The cache isn't part of the npm package.
- `artDir`, `modelsDir`: `art` and `models` inside `assetsDir` (getters in CommonJS).
- `packageDir`: the installed package root.

```js
const p5 = require('@hum2a/persona5-assets');
console.log(p5.packageDir, p5.assetsDir, p5.artDir, p5.modelsDir);
```

## DEFAULT_BASE_URL

```ts
/** Default Worker URL of the private asset store. */
export declare const DEFAULT_BASE_URL: string;
```

`'https://p5.humza.website'`. Used when neither `opts.baseUrl` nor `P5_ASSETS_URL` is set. The older `*.workers.dev` host remains a working alias.

## MissingKeyError

```ts
/** Thrown (code "P5_NO_KEY") when a remote call has no licence key. */
export declare class MissingKeyError extends Error { code: 'P5_NO_KEY'; }
```

Thrown by `authHeaders()`, `pull()` and `fetchManifest()` when no key is available. The CLI exits with code 2 in that case.

## Default export

In CommonJS, `require()` returns an object with every export. In ESM, the default export is the same object, and each export is also named.

```ts
import p5 from '@hum2a/persona5-assets';

const models = p5.list({ type: 'model' });
```

## Types

```ts
export type AssetType = 'art' | 'model';

export interface AssetEntry {
  /** Unique slug id, e.g. "art-persona-5-royal-characters-ann-takamaki-panther-art-p5ranntakamaki" */
  id: string;
  type: AssetType;
  /** e.g. "Persona 5", "Persona 5 Royal", "Persona 5 Strikers" */
  game: string | null;
  /** e.g. "Portraits", "Cut-ins", "Key Visuals and Promo", "Playable Characters" */
  category: string | null;
  character: string | null;
  filename: string;
  /** Storage key / path, using forward slashes, e.g. "assets/art/Persona 5/..." */
  path: string;
  bytes: number;
  /** Hex SHA-256 of the file; pull() verifies downloads against it. */
  sha256: string;
  /** Images only. */
  width?: number;
  /** Images only. */
  height?: number;
  /** Models only, e.g. "PS4", "PC", "Vita", "Switch", "PS3". */
  platform?: string;
  /** Models only, for outfit-style entries. */
  outfit?: string;
}
```

`AssetFilter` is under [list()](#list), and the pull types are under [pull()](#pull). `Manifest` is on the [manifest schema](/manifest) page.
