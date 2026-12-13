<script setup>
import ref from './.vitepress/data/reference.json';
import ReferenceTable from './.vitepress/theme/components/ReferenceTable.vue';
import Stats from './.vitepress/theme/components/Stats.vue';
</script>

# Reference values

Every table on this page is generated from `manifest.json` each time the docs are built or started (`docs/scripts/generate-reference.mjs`), so it matches the package data. Manifest generated at: <code v-text="ref.manifestGeneratedAt" />.

<Stats />

Use these values with [`list()`](/api#list) and the [CLI filters](/cli#filter-options). Matching ignores case and punctuation, and matches whole words, so a shorter value such as `royal` or `portraits` works too. See the [filter cookbook](/filters).

## Games

<ReferenceTable field="games" label="game" />

## Categories

<ReferenceTable field="categories" label="category" />

Some model categories are spelled differently for different rips (for example "Personas / Shadows", "Personas / Shadow" and "Shadows / Personas"). A filter of `personas` matches all of them.

## Platforms (models)

Only model entries have a `platform`.

<ReferenceTable field="platforms" label="platform" :split="false" />

## Model folders

<ReferenceTable field="modelFolders" label="assets/models/ folder" :split="false" />

## Characters

<ReferenceTable field="characters" label="character" />

The `null` row counts entries with no character: non-character artwork and all spin-off art (<span v-text="ref.charactersWithoutValue" /> entries). A `character` filter can still find some of them through their filename, unless `exact` is set.

## File types

<ReferenceTable field="extensions" label="extension" />

## Non-asset files

These files are under `assets/` but have no manifest entry:

<ul>
  <li v-for="f in ref.extraFiles" :key="f"><code v-text="f" /></li>
</ul>
