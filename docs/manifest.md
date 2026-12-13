<script setup>
import ref from './.vitepress/data/reference.json';
</script>

# Manifest schema

`manifest.json` is bundled at the package root and has one entry per asset. The asset files themselves are not in the package; `path` is the storage key used to download them from the private store (see [Worker endpoints](/worker)). It's available as [`manifest`](/api#manifest), and can be imported directly as `@hum2a/persona5-assets/manifest.json`.

Regenerate it from the local cache in the original checkout after adding or removing files:

```bash
cd C:/Users/Humza/Programming/persona5-assets
npm run build:manifest
```

## Top level

```ts
interface Manifest {
  name: string;
  generatedAt: string;
  notice: string;
  count: number;
  extraFiles: string[];
  assets: AssetEntry[];
}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | `string` | `"@hum2a/persona5-assets"` |
| `generatedAt` | `string` | ISO timestamp of when the manifest was built (currently <code v-text="ref.manifestGeneratedAt" />). |
| `notice` | `string` | Copyright / personal-use notice. |
| `count` | `number` | Number of entries in `assets` (currently <code v-text="ref.count" />). |
| `extraFiles` | `string[]` | Files under `assets/` that aren't assets and have no entry: <span v-for="(f, i) in ref.extraFiles" :key="f"><code v-text="f" /><span v-if="i < ref.extraFiles.length - 1">, </span></span>. |
| `assets` | `AssetEntry[]` | The entries, sorted by path. |

## Asset entry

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

| Field | Type | Present on | Meaning |
| --- | --- | --- | --- |
| `id` | `string` | all | Unique slug made from the path without its extension: lowercased, accents removed, `&` turned into `and`, other non-alphanumerics turned into `-`. If two ids would clash, the later one gets `-2`, `-3` and so on. |
| `type` | `'art' \| 'model'` | all | `art` for images under `assets/art/`, `model` for zips under `assets/models/`. |
| `game` | `string \| null` | all | Game title without the platform, e.g. `"Persona 5 Royal"`. Never `null` in the current data. |
| `category` | `string \| null` | all | Folder category for art, or the group before `" - "` in a model filename. Never `null` in the current data. |
| `character` | `string \| null` | all | Character folder name for P5 / P5R character art; the subject of a model. `null` for non-character art and all spin-off art. |
| `filename` | `string` | all | File name with extension. |
| `path` | `string` | all | Storage key, with forward slashes, starting with `assets/`. Also the path inside the local cache, relative to the cache's parent folder. |
| `bytes` | `number` | all | File size in bytes. |
| `sha256` | `string` | all | Hex SHA-256 of the file (64 characters). `pull` checks every download against it and uses it to skip files that are already up to date. |
| `width` | `number` | art | Image width in pixels (<span v-text="ref.withDimensions" /> art entries have dimensions). |
| `height` | `number` | art | Image height in pixels. |
| `platform` | `string` | models | Taken from the model folder name: `PS3`, `PS4`, `PC`, `Vita` or `Switch`. |
| `outfit` | `string` | some models | Outfit name, only on models in the `Outfits` category (<span v-text="ref.outfits" /> entries). |

## Examples

An artwork entry:

```json
{
  "id": "art-persona-5-royal-characters-ann-takamaki-panther-art-p5ranntakamaki",
  "type": "art",
  "game": "Persona 5 Royal",
  "category": "Art",
  "character": "Ann Takamaki (Panther)",
  "filename": "P5RAnnTakamaki.png",
  "path": "assets/art/Persona 5 Royal/Characters/Ann Takamaki (Panther)/Art/P5RAnnTakamaki.png",
  "bytes": 9032905,
  "width": 3113,
  "height": 5220,
  "sha256": "d67485ef40449cc5fbdf6a20c510e202cec8a07daee73d226df362324a07801f"
}
```

A model entry:

```json
{
  "id": "models-persona-5-ps3-non-playable-characters-sadayo-kawakami-maid",
  "type": "model",
  "game": "Persona 5",
  "category": "Non-Playable Characters",
  "character": "Sadayo Kawakami (Maid)",
  "filename": "Non-Playable Characters - Sadayo Kawakami (Maid).zip",
  "path": "assets/models/Persona 5 (PS3)/Non-Playable Characters - Sadayo Kawakami (Maid).zip",
  "bytes": 3554661,
  "platform": "PS3",
  "sha256": "546de427e94b250be7f8caa7f9c9f7264727e964c76cbeb8b45f584defd93c09"
}
```

An outfit model, which has `outfit`:

```json
{
  "id": "models-persona-5-dancing-in-starlight-vita-ren-amamiya-ball-stage-outfit",
  "type": "model",
  "game": "Persona 5 Dancing in Starlight",
  "category": "Outfits",
  "character": "Ren Amamiya",
  "filename": "Ren Amamiya - Ball Stage Outfit.zip",
  "path": "assets/models/Persona 5 Dancing in Starlight (Vita)/Ren Amamiya - Ball Stage Outfit.zip",
  "bytes": 1563831,
  "platform": "Vita",
  "outfit": "Ball Stage Outfit",
  "sha256": "7b26660c4fb044f01b6a062d9dad392e45a6f26fe7509b8fcaf27c3e56f3bc4f"
}
```

A spin-off artwork entry, where `character` is `null`:

```json
{
  "id": "art-spin-offs-persona-5-dancing-in-starlight-characters-futaba-p5d-art",
  "type": "art",
  "game": "Persona 5 Dancing in Starlight",
  "category": "Characters",
  "character": null,
  "filename": "Futaba P5D Art.png",
  "path": "assets/art/Spin-offs/Persona 5 Dancing in Starlight/Characters/Futaba P5D Art.png",
  "bytes": 259985,
  "width": 426,
  "height": 705,
  "sha256": "2b2978b2c6a50d230f84ba5f766e576e0488bf89075ad4e9e10edde336cad2fc"
}
```

## How fields are derived from folders

Artwork (`assets/art/...`):

| Layout | `game` | `character` | `category` |
| --- | --- | --- | --- |
| `Persona 5/Characters/<character>/<category>/<file>` | `Persona 5` | folder name | folder name |
| `Persona 5/<category>/<file>` | `Persona 5` | `null` | folder name |
| `Persona 5 Royal/Characters/<character>/<category>/<file>` | `Persona 5 Royal` | folder name | folder name |
| `Spin-offs/<game>/<category>/<file>` | `<game>` | `null` | folder name |

Models (`assets/models/<game> (<platform>)/<file>.zip`):

- `game` and `platform` come from the folder name.
- If the file name is `"<group> - <subject>"` and the left side names a group (contains character, persona, shadow, location, content or NPC), `category` is the left side and `character` is the right side. Underscores become ` / `.
- Otherwise, if it contains `" - "`, the left side is the `character`, `category` is `Outfits`, and the right side is `outfit`.
- Otherwise `category` is `null` and `character` is the file name.
