# list() filter cookbook

Copy a snippet, then change the values. Every snippet uses:

```js
const p5 = require('@hum2a/persona5-assets');
```

The valid values for each filter are listed on [Reference values](/values), which is generated from `manifest.json`.

## By type

```js
const art = p5.list({ type: 'art' });
const models = p5.list({ type: 'model' });
```

`type` is always matched exactly (after lowercasing), so `'models'` matches nothing.

## By game

```js
const royal = p5.list({ game: 'Persona 5 Royal' });
const strikers = p5.list({ game: 'Strikers' });          // whole-word match inside the name
const tactica = p5.list({ game: 'Persona 5 Tactica' });
```

`game: 'Persona 5'` also matches "Persona 5 Royal", "Persona 5 Strikers" and so on, because "Persona 5" appears as whole words in those names. Add `exact: true` for the original game only:

```js
const onlyPersona5 = p5.list({ game: 'Persona 5', exact: true });
const onlyPersona5Art = p5.list({ type: 'art', game: 'Persona 5', exact: true });
```

## By character

```js
const ann = p5.list({ character: 'ann' });
const joker = p5.list({ character: 'joker' });
const morganaArt = p5.list({ type: 'art', character: 'Morgana' });
```

Without `exact`, `character` matches the `character` field **or** the `filename`. So `'joker'` finds "Joker (Protagonist)" art, spin-off files such as "P5S Joker.png" (whose `character` is `null`), and models such as "Joker / Player".

With `exact: true`, only the `character` field is compared, and it must be equal:

```js
const jokerExact = p5.list({ character: 'Joker (Protagonist)', exact: true });
```

Spin-off art has `character: null`, so `character` filters only reach it through the filename, and never with `exact: true`.

## By category

```js
const portraits = p5.list({ type: 'art', category: 'portraits' });
const cutins = p5.list({ category: 'Cut-ins' });
const outfits = p5.list({ type: 'model', category: 'Outfits' });
const personas = p5.list({ category: 'personas' }); // art "Personas" and model "Personas / Shadows" etc.
```

## By platform (models)

Only model entries have a `platform`, so a platform filter returns models only.

```js
const ps4Models = p5.list({ platform: 'PS4' });
const vitaOutfits = p5.list({ platform: 'Vita', category: 'Outfits' });
const royalPc = p5.list({ game: 'Persona 5 Royal', platform: 'PC' });
```

## Free-text search

`search` looks for the text anywhere (substring, not whole words) in the id, filename, game, category and character.

```js
const mask = p5.list({ search: 'mask' });
const wallpaper = p5.list({ type: 'art', search: 'wallpaper' });
```

## Combining filters

Filters are combined with AND: an entry must match all of them.

```js
const royalAnnPortraits = p5.list({
  type: 'art',
  game: 'Persona 5 Royal',
  character: 'Ann',
  category: 'Portraits',
});
```

## Turning results into paths

```js
const paths = p5
  .list({ type: 'art', game: 'Persona 5 Royal', category: 'Cut-ins' })
  .map((a) => p5.absolutePath(a));
```

## Sorting and picking

`list()` returns entries in manifest order (sorted by path). Sort or slice the result yourself:

```js
const largest = p5
  .list({ type: 'art' })
  .sort((a, b) => b.bytes - a.bytes)
  .slice(0, 10)
  .map((a) => ({ id: a.id, mb: (a.bytes / 1024 / 1024).toFixed(1) }));

const wide = p5.list({ type: 'art' }).filter((a) => (a.width ?? 0) > (a.height ?? 0));
```

## Counting by a field

```js
const counts = {};
for (const a of p5.list({ type: 'model' })) {
  counts[a.category] = (counts[a.category] ?? 0) + 1;
}
console.log(counts);
```

## Matching several values (OR)

Pass one filter at a time and merge, keeping each entry once:

```js
const wanted = ['Portraits', 'Cut-ins'];
const entries = [...new Set(wanted.flatMap((category) => p5.list({ type: 'art', category })))];
```

## Same filters from the command line

The [CLI](/cli) accepts the same filters as options:

```bash
npx persona5-assets list --type art --game "Persona 5 Royal" --category portraits
npx persona5-assets list --game "Persona 5" --exact --json
```
