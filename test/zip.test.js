'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { readZipEntries, extractZip } = require('../lib/zip');
const { buildZip } = require('./helpers/zip-builder');

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'p5a-zip-test-'));
}

test('reads stored and deflated entries in order', () => {
  const zip = buildZip([
    { name: 'stored.txt', content: 'stored contents' },
    { name: 'nested/deflated.txt', content: 'deflated contents '.repeat(50), method: 8 },
  ]);

  const entries = readZipEntries(zip);
  assert.deepEqual(
    entries.map((e) => e.name),
    ['stored.txt', 'nested/deflated.txt'],
  );
  assert.equal(entries[0].method, 0);
  assert.equal(entries[1].method, 8);
});

test('extracts stored and deflated files to disk', () => {
  const dest = tempDir();
  const zip = buildZip([
    { name: 'a.txt', content: 'alpha' },
    { name: 'sub/b.txt', content: 'bravo '.repeat(100), method: 8 },
  ]);

  const count = extractZip(zip, dest);

  assert.equal(count, 2);
  assert.equal(fs.readFileSync(path.join(dest, 'a.txt'), 'utf8'), 'alpha');
  assert.equal(fs.readFileSync(path.join(dest, 'sub', 'b.txt'), 'utf8'), 'bravo '.repeat(100));
});

test('creates directory entries without counting them as files', () => {
  const dest = tempDir();
  const count = extractZip(buildZip([{ name: 'empty/', content: '' }]), dest);

  assert.equal(count, 0);
  assert.ok(fs.statSync(path.join(dest, 'empty')).isDirectory());
});

test('rejects a buffer that is not a zip', () => {
  assert.throws(() => readZipEntries(Buffer.from('this is definitely not a zip file')), /EOCD not found/);
});

test('rejects a path that escapes the destination', () => {
  const dest = tempDir();
  const zip = buildZip([{ name: '../escaped.txt', content: 'nope' }]);

  assert.throws(() => extractZip(zip, dest), /unsafe path/);
  assert.equal(fs.existsSync(path.join(dest, '..', 'escaped.txt')), false);
});

test('rejects an absolute path entry', () => {
  const dest = tempDir();
  const zip = buildZip([{ name: '/absolute-escape.txt', content: 'nope' }]);

  assert.throws(() => extractZip(zip, dest), /unsafe path/);
});

test('normalises backslash separators before checking safety', () => {
  const dest = tempDir();
  const zip = buildZip([{ name: '..\\escaped.txt', content: 'nope' }]);

  assert.throws(() => extractZip(zip, dest), /unsafe path/);
});

test('rejects encrypted entries', () => {
  const dest = tempDir();
  const zip = buildZip([{ name: 'secret.txt', content: 'shh', encrypted: true }]);

  assert.throws(() => extractZip(zip, dest), /encrypted zip entry/);
});

test('rejects an unsupported compression method', () => {
  const dest = tempDir();
  const zip = buildZip([{ name: 'bzip2.bin', content: 'data', method: 12 }]);

  assert.throws(() => extractZip(zip, dest), /unsupported compression method 12/);
});
