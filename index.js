'use strict';
const fs = require('fs');
const path = require('path');
const remote = require('./lib/remote');

const packageDir = __dirname;
// Local cache of the asset files. Not included in the npm package: use pull() / `persona5-assets pull` to download.
const assetsDir = process.env.P5_ASSETS_DIR ? path.resolve(process.env.P5_ASSETS_DIR) : path.join(packageDir, 'assets');
const manifestPath = path.join(packageDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const norm = (s) => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Match if equal, or if the filter is contained in the value (case/punctuation-insensitive).
function matches(value, filter) {
  if (filter == null || filter === '') return true;
  const v = norm(value);
  const f = norm(filter);
  if (!f) return true;
  if (v === f) return true;
  return (' ' + v + ' ').includes(' ' + f + ' ');
}

/**
 * List assets from the manifest, optionally filtered.
 * filter: { type, game, character, category, platform, search, exact }
 */
function list(filter = {}) {
  const f = filter || {};
  return manifest.assets.filter((a) => {
    if (f.type && norm(a.type) !== norm(f.type)) return false;
    if (f.exact) {
      for (const k of ['game', 'character', 'category', 'platform']) {
        if (f[k] != null && norm(a[k]) !== norm(f[k])) return false;
      }
    } else {
      if (!matches(a.game, f.game)) return false;
      if (f.character != null && !matches(a.character, f.character) && !matches(a.filename, f.character)) return false;
      if (!matches(a.category, f.category)) return false;
      if (!matches(a.platform, f.platform)) return false;
    }
    if (f.search) {
      const hay = norm([a.id, a.filename, a.game, a.category, a.character].join(' '));
      if (!hay.includes(norm(f.search))) return false;
    }
    return true;
  });
}

function find(idOrRelPath) {
  if (!idOrRelPath) return undefined;
  const q = String(idOrRelPath);
  let hit = manifest.assets.find((a) => a.id === q);
  if (hit) return hit;
  const rel = q.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  const relAssets = rel.startsWith('assets/') ? rel : 'assets/' + rel;
  hit = manifest.assets.find((a) => a.path === relAssets || a.path.toLowerCase() === relAssets.toLowerCase());
  if (hit) return hit;
  return manifest.assets.find((a) => a.filename === q);
}

/** Absolute path where an entry lives in the local cache (whether or not the file is there). */
function absolutePath(entry) {
  return path.join(assetsDir, ...entry.path.replace(/^assets\//, '').split('/'));
}

/** True if the entry's file exists in the local cache. */
function hasLocalFile(entry) {
  return fs.existsSync(absolutePath(entry));
}

/** True if the local asset cache folder exists (it is not shipped with the npm package). */
function hasLocalFiles() {
  return fs.existsSync(assetsDir);
}

function missingLocalError(entry) {
  const e = new Error(
    'persona5-assets: "' + entry.path + '" is not available locally (looked in ' + assetsDir + ').\n' +
      '  The npm package only ships code and the manifest. Download files with\n' +
      '    npx persona5-assets pull <dest> [filters]   (needs P5_ASSETS_KEY)\n' +
      '  or pull(filter, dest) from the API, or set P5_ASSETS_DIR to a folder that has art/ and models/.'
  );
  e.code = 'P5_NOT_LOCAL';
  return e;
}

/** Absolute local path for an asset id, manifest path, or filename. Throws if unknown or not available locally. */
function resolve(idOrRelPath) {
  const hit = find(idOrRelPath);
  if (!hit) throw new Error('persona5-assets: no asset matches "' + idOrRelPath + '"');
  const p = absolutePath(hit);
  if (!fs.existsSync(p)) throw missingLocalError(hit);
  return p;
}

/** Download matching assets from the private store. See README. */
function pull(filter, dest, opts) {
  return remote.pull(list, filter, dest, opts);
}

/** Remote URL for an entry, id, or path (fetch it with authHeaders()). */
function fileUrl(idOrEntry, opts) {
  const entry = typeof idOrEntry === 'string' ? find(idOrEntry) : idOrEntry;
  if (!entry) throw new Error('persona5-assets: no asset matches "' + idOrEntry + '"');
  return remote.fileUrl(entry, opts);
}

module.exports = {
  assetsDir,
  packageDir,
  manifest,
  list,
  find,
  resolve,
  absolutePath,
  hasLocalFile,
  hasLocalFiles,
  pull,
  fileUrl,
  manifestUrl: remote.manifestUrl,
  authHeaders: remote.authHeaders,
  fetchManifest: remote.fetchManifest,
  DEFAULT_BASE_URL: remote.DEFAULT_BASE_URL,
  MissingKeyError: remote.MissingKeyError,
  get artDir() { return path.join(assetsDir, 'art'); },
  get modelsDir() { return path.join(assetsDir, 'models'); },
};
