#!/usr/bin/env node
// Generates .vitepress/data/reference.json from the package's manifest.json,
// so the reference tables in the docs always match the data.
// Run automatically before "dev" and "build" (see package.json).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const docsDir = path.resolve(here, '..');
const manifestPath = path.resolve(docsDir, '..', 'manifest.json');
const outDir = path.join(docsDir, '.vitepress', 'data');
const outFile = path.join(outDir, 'reference.json');

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const assets = manifest.assets;

const countBy = (items, keyFn) => {
  const map = new Map();
  for (const a of items) {
    const k = keyFn(a);
    if (!map.has(k)) map.set(k, { value: k, total: 0, art: 0, model: 0 });
    const row = map.get(k);
    row.total++;
    if (a.type === 'art') row.art++;
    if (a.type === 'model') row.model++;
  }
  return [...map.values()].sort((x, y) => String(x.value).localeCompare(String(y.value)));
};

const sum = (items) => items.reduce((n, a) => n + (a.bytes || 0), 0);

const data = {
  source: 'manifest.json',
  manifestGeneratedAt: manifest.generatedAt,
  count: manifest.count,
  entries: assets.length,
  art: assets.filter((a) => a.type === 'art').length,
  model: assets.filter((a) => a.type === 'model').length,
  bytes: { total: sum(assets), art: sum(assets.filter((a) => a.type === 'art')), model: sum(assets.filter((a) => a.type === 'model')) },
  extraFiles: manifest.extraFiles || [],
  games: countBy(assets, (a) => a.game),
  categories: countBy(assets, (a) => a.category),
  platforms: countBy(assets.filter((a) => a.type === 'model'), (a) => a.platform ?? null),
  characters: countBy(assets, (a) => a.character ?? null),
  charactersWithoutValue: assets.filter((a) => a.character == null).length,
  modelFolders: countBy(assets.filter((a) => a.type === 'model'), (a) => a.path.split('/')[2]),
  extensions: countBy(assets, (a) => path.extname(a.filename).toLowerCase()),
  outfits: assets.filter((a) => a.outfit != null).length,
  withDimensions: assets.filter((a) => a.width != null && a.height != null).length,
};

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n');
console.log('[generate-reference] wrote ' + path.relative(docsDir, outFile) + ' (' + data.entries + ' entries, ' + data.games.length + ' games, ' + data.categories.length + ' categories, ' + data.characters.length + ' character values)');
