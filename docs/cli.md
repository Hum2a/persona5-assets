# CLI reference

The package installs a `persona5-assets` command (`bin/persona5-assets.js`). Default download API: [`https://p5.humza.website`](https://p5.humza.website/health). Run it with `npx` from a project that has the package installed:

```bash
npx persona5-assets --help
```

## Synopsis

```text
persona5-assets list [filters] [--json] [--paths]
persona5-assets pull <destDir> [filters] [--extract-models] [--flat] [--dry-run] [--key <key>] [--url <baseUrl>] [--concurrency <n>] [--quiet]
persona5-assets copy <destDir> [filters] [--extract-models] [--flat] [--dry-run]   (needs a local asset cache)
persona5-assets info <id|relativePath>
persona5-assets games | characters | categories
persona5-assets --help | --version
```

With no command, `help`, or `--help`, it prints the help text. `--version` prints the package version.

## Filter options

`list`, `pull`, `copy`, `games`, `characters` and `categories` all accept the same filters. They behave exactly like the matching [`list()`](/api#list) options.

| Option | Same as | Notes |
| --- | --- | --- |
| `--type art\|model` | `type` | Exact match after lowercasing. |
| `--game <name>` | `game` | Whole-word match. `--game "Persona 5"` matches every game; add `--exact`. |
| `--character <name>` | `character` | Matches the character field or the filename. |
| `--category <name>` | `category` | Whole-word match. |
| `--platform <p>` | `platform` | Models only: `PS3`, `PS4`, `PC`, `Vita`, `Switch`. |
| `--search <text>` | `search` | Substring search across id, filename, game, category and character. |
| `--exact` | `exact: true` | Exact equality for game, character, category and platform. |

Write values with a space or with `=`: `--game "Persona 5 Royal"` or `--game="Persona 5 Royal"`. Quote values that contain spaces.

## pull

Downloads matching assets from the private store into `<destDir>` (resolved relative to the current folder). If `<destDir>` is missing, it prints the help and exits with code 1.

By default, files go to `<destDir>/art/...` and `<destDir>/models/...` (the manifest path without `assets/`).

| Option | Effect |
| --- | --- |
| `--key <key>` | Licence key. Takes priority over `P5_ASSETS_KEY`. Prefer the environment variable, because flags can end up in shell history. |
| `--url <baseUrl>` | API base URL. Takes priority over `P5_ASSETS_URL`. Default: `https://p5.humza.website`. |
| `--concurrency <n>` | Parallel downloads, clamped to 1–32. Default 6. |
| `--quiet` | No progress or plan output; only the summary (errors are still printed). |
| `--extract-models` | Unzip each matching model into `<destDir>/models/<game folder>/<model name>/` instead of saving the zip. |
| `--flat` | Put files directly in `<destDir>`. With `--extract-models`, each model goes to `<destDir>/<model name>/`. Name clashes get ` (2)`, ` (3)` suffixes. |
| `--dry-run` | Print `<path>  ->  <destination>` for each match and a `Would pull N file(s)` line. Nothing is downloaded and no key is needed. |

Behaviour:

- Each download is checked against the manifest's size and SHA-256 before it's moved into place.
- Files already in `<destDir>` with a matching size and SHA-256 are skipped, so re-running `pull` only downloads what's missing or changed. With `--extract-models`, an extracted model is skipped if its `.persona5-assets.sha256` marker matches.
- Network errors, HTTP 429 and 5xx responses are retried up to 4 times per file, with backoff.
- Progress is printed to stderr every 10%.

Output summary:

```text
Pulled into <destDir>: N downloaded (size), N already up to date[, N model(s) extracted (N files)][, N FAILED], N matched.
```

```bash
npx persona5-assets pull public/p5 --game "Persona 5 Royal" --type art
npx persona5-assets pull public/p5 --character joker --category portraits
npx persona5-assets pull assets/models --type model --platform PC --extract-models
npx persona5-assets pull public/p5 --search "key visual" --flat
npx persona5-assets pull public/p5 --type model --dry-run
npx persona5-assets pull public/p5 --type art --concurrency 12 --quiet
npx persona5-assets pull public/p5 --type art --key p5a_xxx    # placeholder, not a real key
```

With no key, `pull` prints the "no licence key" message and exits with code **2**. If the key is rejected (HTTP 401), it prints `the licence key was rejected (401). Check P5_ASSETS_KEY.` and exits with code **1**. If some files fail, each failure is printed and the exit code is **1**.

## list

Prints one tab-separated line per matching asset:

```text
<id>  <type>  <game> (<platform>)  <category or ->  <character or ->  <width>x<height> or <size>
```

The number of matches goes to stderr. Works offline, no key needed.

| Option | Effect |
| --- | --- |
| `--json` | Print the matching manifest entries as a JSON array. |
| `--paths` | Print each entry's local cache path ([`absolutePath()`](/api#absolutepath)), one per line, whether or not the file exists. |

```bash
npx persona5-assets list
npx persona5-assets list --type model
npx persona5-assets list --game "Persona 5 Royal" --type art
npx persona5-assets list --character ann --category portraits --json
npx persona5-assets list --game "Persona 5" --exact --type model
```

## copy

Copies matching assets from the **local asset cache** into `<destDir>`, keeping the `art/...` and `models/...` structure. The cache is `P5_ASSETS_DIR` if set, otherwise `assets/` inside the installed package, which the npm package doesn't include. So after `npm i @hum2a/persona5-assets`, use `pull` instead.

If any matching file isn't in the cache (and it's not a dry run), `copy` prints how many are missing and suggests `pull`, then exits with code 1. It doesn't throw the `P5_NOT_LOCAL` error itself; that error comes from [`resolve()`](/api#resolve).

| Option | Effect |
| --- | --- |
| `--extract-models` | Unzip each matching model into `<destDir>/models/<game folder>/<model name>/`. |
| `--flat` | Put files directly in `<destDir>` (clashes get numeric suffixes). Unlike `pull`, `copy` also avoids names that already exist on disk. |
| `--dry-run` | Print what would be copied without writing. A dry run doesn't check the cache. |

```bash
npx persona5-assets copy ./out --type art --game "Persona 5 Royal"
```

The built-in unzipper supports stored and deflate entries, fails on ZIP64 archives and encrypted entries, and refuses paths that would escape the destination folder.

## info

Prints one entry as JSON, plus `local` (the local cache path if the file is there, otherwise `null`) and `url` (the remote URL, which needs the auth header to fetch). Lookup is the same as [`find()`](/api#find). If nothing matches, it prints `No asset matches "..."` and exits with code 1.

```bash
npx persona5-assets info models-persona-5-tactica-pc-playable-characters-toshiro-kasukabe
npx persona5-assets info "Locations - Cafe Leblanc.zip"
```

```json
{
  "id": "models-persona-5-tactica-pc-playable-characters-toshiro-kasukabe",
  "type": "model",
  "game": "Persona 5 Tactica",
  "category": "Playable Characters",
  "character": "Toshiro Kasukabe",
  "filename": "Playable Characters - Toshiro Kasukabe.zip",
  "path": "assets/models/Persona 5 Tactica (PC)/Playable Characters - Toshiro Kasukabe.zip",
  "bytes": 5842822,
  "platform": "PC",
  "sha256": "…",
  "local": null,
  "url": "https://p5.humza.website/v1/file/assets/models/Persona%205%20Tactica%20(PC)/Playable%20Characters%20-%20Toshiro%20Kasukabe.zip"
}
```

(`sha256` is shortened here. The real output has the full 64-character checksum, and `local` shows a path on a machine that has the cache.)

## games, characters, categories

Print the count for each distinct value of that field, sorted alphabetically. Entries with no value are grouped under `-`. Filters apply.

```bash
npx persona5-assets games
npx persona5-assets games --type model
npx persona5-assets characters --type art
npx persona5-assets categories --game "Persona 5 Royal"
```

## Exit codes

| Code | When |
| --- | --- |
| 0 | Success, help, version, or a dry run. |
| 1 | Unknown command; `pull` or `copy` without `<destDir>`; `info` with no match; `copy` when files aren't in the local cache; `pull` when the key was rejected (401) or some files failed; any other error. |
| 2 | `pull` with no licence key (neither `--key` nor `P5_ASSETS_KEY`). |
