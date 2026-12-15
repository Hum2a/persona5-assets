'use strict';
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const pkg = require('../package.json');
const bin = path.join(__dirname, '..', 'bin', 'persona5-assets.js');

// Run the CLI with a clean environment so a developer's real P5_ASSETS_KEY or
// P5_ASSETS_DIR can never be used by the tests.
function run(args, extraEnv = {}) {
  const env = { ...process.env, ...extraEnv };
  delete env.P5_ASSETS_KEY;
  delete env.P5_ASSETS_URL;
  delete env.P5_ASSETS_DIR;
  return spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', env });
}

test('--help exits 0 and prints usage', () => {
  const r = run(['--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.match(r.stdout, /persona5-assets list/);
});

test('no arguments prints help', () => {
  const r = run([]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
});

test('--version prints the package version', () => {
  const r = run(['--version']);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.trim(), pkg.version);
});

test('an unknown command exits non-zero', () => {
  const r = run(['definitely-not-a-command']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Unknown command/);
});

test('list --json prints parseable JSON', () => {
  const r = run(['list', '--json']);
  assert.equal(r.status, 0);
  const items = JSON.parse(r.stdout);
  assert.ok(Array.isArray(items));
  assert.ok(items.length > 0);
});

test('list honours filter flags', () => {
  const r = run(['list', '--type', 'model', '--game', 'Persona 5', '--json']);
  assert.equal(r.status, 0);
  const items = JSON.parse(r.stdout);
  assert.ok(items.length > 0);
  for (const a of items) {
    assert.equal(a.type, 'model');
    assert.match(a.game, /Persona 5/);
  }
});

test('list --game=value form works', () => {
  const r = run(['list', '--game=Persona 5 Royal', '--type=art', '--json']);
  assert.equal(r.status, 0);
  const items = JSON.parse(r.stdout);
  assert.ok(items.length > 0);
  assert.ok(items.every((a) => a.game === 'Persona 5 Royal' && a.type === 'art'));
});

test('boolean flags do not swallow the next argument', () => {
  const r = run(['list', '--paths', '--type', 'art']);
  assert.equal(r.status, 0);
  const lines = r.stdout.trim().split(/\r?\n/);
  assert.ok(lines.length > 0);
  assert.ok(lines.every((line) => path.isAbsolute(line)));

  const filtered = run(['list', '--json', '--type', 'art']);
  assert.equal(filtered.status, 0);
  const items = JSON.parse(filtered.stdout);
  assert.ok(items.length > 0);
  assert.ok(items.every((a) => a.type === 'art'));
});

test('info prints one asset as JSON', () => {
  const id = require('../manifest.json').assets[0].id;
  const r = run(['info', id]);
  assert.equal(r.status, 0);
  const asset = JSON.parse(r.stdout);
  assert.equal(asset.id, id);
  assert.match(asset.url, /\/v1\/file\/assets\//);
});

test('info exits non-zero for an unknown asset', () => {
  const r = run(['info', 'definitely-not-an-asset']);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /No asset matches/);
});

test('games summarises the manifest', () => {
  const r = run(['games']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Persona 5 Royal/);
});

test('pull --dry-run needs no key and writes nothing', () => {
  const dest = path.join(os.tmpdir(), 'p5a-cli-dry-' + process.pid + '-' + Date.now());
  const r = run(['pull', dest, '--type', 'art', '--dry-run', '--quiet']);

  assert.equal(r.status, 0);
  assert.match(r.stdout, /Would pull \d+ file\(s\) into /);
  assert.equal(fs.existsSync(dest), false, 'dry run must not create the destination');
});

test('pull without a key exits 2 with a helpful message', () => {
  const dest = path.join(os.tmpdir(), 'p5a-cli-nokey-' + process.pid);
  const r = run(['pull', dest, '--type', 'art', '--quiet']);

  assert.equal(r.status, 2);
  assert.match(r.stderr, /P5_ASSETS_KEY/);
  assert.equal(fs.existsSync(dest), false);
});

test('pull without a destination exits 1', () => {
  const r = run(['pull']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /missing <destDir>/);
});

test('copy without a local cache exits 1', () => {
  const dest = path.join(os.tmpdir(), 'p5a-cli-copy-' + process.pid);
  const r = run(['copy', dest, '--type', 'art'], { P5_ASSETS_DIR: path.join(os.tmpdir(), 'p5a-empty-cache-' + process.pid) });

  assert.equal(r.status, 1);
  assert.match(r.stderr, /not in the local cache/);
});
