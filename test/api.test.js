'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

// index.js reads P5_ASSETS_DIR when it is required, so point it at an empty
// cache before the first require. Nothing here touches the real asset store.
const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p5a-api-test-'));
process.env.P5_ASSETS_DIR = cacheDir;
delete process.env.P5_ASSETS_KEY;

const p5 = require('../index.js');

const all = p5.manifest.assets;
const byGame = (game) => all.filter((a) => a.game === game).length;
const byType = (type) => all.filter((a) => a.type === type).length;

test('list() returns every manifest entry when unfiltered', () => {
  const items = p5.list();
  assert.equal(items.length, all.length);
  assert.equal(p5.manifest.count, all.length);
});

test('list() filters by type, case-insensitively', () => {
  assert.equal(p5.list({ type: 'art' }).length, byType('art'));
  assert.equal(p5.list({ type: 'ART' }).length, byType('art'));
  assert.equal(p5.list({ type: 'model' }).length, byType('model'));
  assert.equal(p5.list({ type: 'art' }).length + p5.list({ type: 'model' }).length, all.length);
  assert.deepEqual(p5.list({ type: 'nope' }), []);
});

test('list() matches game names case-insensitively', () => {
  const royal = p5.list({ game: 'PERSONA 5 ROYAL' });
  assert.equal(royal.length, byGame('Persona 5 Royal'));
  assert.ok(royal.every((a) => a.game === 'Persona 5 Royal'));
});

test('list() without exact matches a game prefix across titles', () => {
  // "Persona 5" is a whole-word prefix of every game name in the manifest.
  assert.equal(p5.list({ game: 'Persona 5' }).length, all.length);
});

test('list() with exact only matches the whole value', () => {
  assert.equal(p5.list({ game: 'Persona 5', exact: true }).length, byGame('Persona 5'));
});

test('list() matches whole words, not partial words', () => {
  const ann = p5.list({ character: 'ann' });
  assert.ok(ann.length > 0, 'expected a character match for "ann"');
  assert.deepEqual(p5.list({ character: 'takam' }), [], '"takam" is part of a word, not a whole word');
});

test('list() can match a character against the filename', () => {
  const sample = all.find((a) => a.character && a.filename);
  const stem = sample.filename.replace(/\.[^.]+$/, '');
  const hits = p5.list({ character: stem });
  assert.ok(hits.some((a) => a.id === sample.id));
});

test('list() filters by platform', () => {
  const ps3 = p5.list({ platform: 'PS3' });
  assert.ok(ps3.length > 0);
  assert.ok(ps3.every((a) => a.platform === 'PS3'));
});

test('list() search looks at id, filename, game, category and character', () => {
  const hits = p5.list({ search: 'joker' });
  assert.ok(hits.length > 0);
  for (const a of hits) {
    const hay = [a.id, a.filename, a.game, a.category, a.character].join(' ').toLowerCase();
    assert.ok(hay.includes('joker'), a.id + ' does not contain the search term');
  }
});

test('list() combines filters', () => {
  const hits = p5.list({ type: 'model', game: 'Persona 5' });
  assert.ok(hits.length > 0);
  assert.ok(hits.every((a) => a.type === 'model' && a.game.includes('Persona 5')));
});

test('list() ignores empty filter values', () => {
  assert.equal(p5.list({ game: '', type: '', search: '', character: null }).length, all.length);
});

test('find() resolves an id, a path, a filename and a backslash path', () => {
  const sample = all.find((a) => a.path.includes('/')) || all[0];
  assert.equal(p5.find(sample.id).id, sample.id);
  assert.equal(p5.find(sample.path).id, sample.id);
  assert.equal(p5.find('./' + sample.path).id, sample.id);
  assert.equal(p5.find(sample.path.replace(/^assets\//, '')).id, sample.id);
  assert.equal(p5.find(sample.path.replace(/\//g, '\\')).id, sample.id);
  assert.equal(p5.find(sample.filename).id, sample.id);
});

test('find() returns undefined for empty or unknown input', () => {
  assert.equal(p5.find(''), undefined);
  assert.equal(p5.find(undefined), undefined);
  assert.equal(p5.find('definitely-not-an-asset'), undefined);
});

test('resolve() throws for an unknown asset', () => {
  assert.throws(() => p5.resolve('definitely-not-an-asset'), /no asset matches/);
});

test('resolve() reports a missing local file with P5_NOT_LOCAL', () => {
  const sample = all[0];
  assert.throws(
    () => p5.resolve(sample.id),
    (err) => err.code === 'P5_NOT_LOCAL' && /not available locally/.test(err.message),
  );
});

test('resolve() returns the absolute path once the file exists', () => {
  const sample = all[0];
  const target = p5.absolutePath(sample);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, 'fixture');

  try {
    assert.equal(p5.resolve(sample.id), target);
    assert.equal(p5.hasLocalFile(sample), true);
    assert.equal(p5.hasLocalFiles(), true);
  } finally {
    fs.rmSync(target, { force: true });
  }
});

test('fileUrl() builds a licence-gated URL from the default base', () => {
  const sample = all[0];
  const url = p5.fileUrl(sample);
  assert.ok(url.startsWith(p5.DEFAULT_BASE_URL + '/v1/file/assets/'));
  assert.ok(url.includes(encodeURIComponent(sample.path.split('/').pop())));
  assert.equal(url, p5.fileUrl(sample.id));
});

test('fileUrl() accepts an options object and strips trailing slashes', () => {
  const sample = all[0];
  assert.ok(p5.fileUrl(sample, { baseUrl: 'https://example.test///' }).startsWith('https://example.test/v1/file/'));
});

test('fileUrl() throws for an unknown asset', () => {
  assert.throws(() => p5.fileUrl('definitely-not-an-asset'), /no asset matches/);
});

test('authHeaders() refuses to run without a key', () => {
  delete process.env.P5_ASSETS_KEY;
  assert.throws(
    () => p5.authHeaders(),
    (err) => err.code === 'P5_NO_KEY' && err instanceof p5.MissingKeyError,
  );
});

test('authHeaders() sends a bearer token and trims it', () => {
  process.env.P5_ASSETS_KEY = '  dummy-key-for-tests  ';
  try {
    assert.deepEqual(p5.authHeaders(), { authorization: 'Bearer dummy-key-for-tests' });
    assert.deepEqual(p5.authHeaders({ key: 'explicit' }), { authorization: 'Bearer explicit' });
  } finally {
    delete process.env.P5_ASSETS_KEY;
  }
});

test('authHeaders() never leaks the key in the error message', () => {
  process.env.P5_ASSETS_KEY = '   ';
  try {
    assert.throws(
      () => p5.authHeaders(),
      (err) => !err.message.includes('dummy') && err.code === 'P5_NO_KEY',
    );
  } finally {
    delete process.env.P5_ASSETS_KEY;
  }
});
