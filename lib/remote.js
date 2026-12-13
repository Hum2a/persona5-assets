'use strict';
// Remote access to the licence-gated asset store (Cloudflare Worker in front of a private R2 bucket).
// Node 18+ only: uses the built-in fetch. No dependencies.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');
const { extractZip } = require('./zip');

const DEFAULT_BASE_URL = 'https://persona5-assets-api.humzab.workers.dev';

function baseUrl(opts) {
  return String((opts && opts.baseUrl) || process.env.P5_ASSETS_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function licenceKey(opts) {
  return String((opts && opts.key) || process.env.P5_ASSETS_KEY || '').trim();
}

class MissingKeyError extends Error {
  constructor() {
    super(
      'persona5-assets: no licence key. Set the P5_ASSETS_KEY environment variable (or pass --key / { key }).\n' +
        '  The asset files are private; only the package owner has a key. On Cloudflare Pages/Workers Builds,\n' +
        '  add P5_ASSETS_KEY as an encrypted build variable in the project settings.'
    );
    this.name = 'MissingKeyError';
    this.code = 'P5_NO_KEY';
  }
}

function encodeKey(p) {
  return String(p).split('/').map(encodeURIComponent).join('/');
}

/** URL of one asset on the remote store. Accepts a manifest entry or its path ("assets/..."). Needs the licence key to fetch. */
function fileUrl(entryOrPath, opts) {
  const p = typeof entryOrPath === 'string' ? entryOrPath : entryOrPath && entryOrPath.path;
  if (!p) throw new Error('persona5-assets: fileUrl needs a manifest entry or an "assets/..." path');
  return baseUrl(opts) + '/v1/file/' + encodeKey(p);
}

function manifestUrl(opts) {
  return baseUrl(opts) + '/v1/manifest';
}

/** Headers to send with a request to fileUrl()/manifestUrl(). */
function authHeaders(opts) {
  const key = licenceKey(opts);
  if (!key) throw new MissingKeyError();
  return { authorization: 'Bearer ' + key };
}

function sha256File(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(file).on('error', reject).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex')));
  });
}

async function fileMatches(file, entry) {
  try {
    const st = fs.statSync(file);
    if (!st.isFile() || st.size !== entry.bytes) return false;
    if (!entry.sha256) return true;
    return (await sha256File(file)) === entry.sha256;
  } catch {
    return false;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Download one entry to `out`, verifying size and sha256. Writes to a temp file first, then renames.
async function download(entry, out, opts) {
  const headers = authHeaders(opts);
  const url = fileUrl(entry, opts);
  const retries = opts.retries == null ? 4 : opts.retries;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt) await sleep(Math.min(30000, 500 * 2 ** attempt + Math.random() * 250));
    let res;
    try {
      res = await fetch(url, { headers });
    } catch (err) {
      lastErr = err;
      continue;
    }
    if (res.status === 401) {
      const e = new Error('persona5-assets: the licence key was rejected (401). Check P5_ASSETS_KEY.');
      e.code = 'P5_BAD_KEY';
      throw e;
    }
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get('retry-after'));
      lastErr = new Error('HTTP ' + res.status + ' for ' + entry.path);
      if (ra) await sleep(ra * 1000);
      continue;
    }
    if (!res.ok) throw new Error('persona5-assets: HTTP ' + res.status + ' for ' + entry.path);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const tmp = out + '.' + process.pid + '.' + crypto.randomBytes(4).toString('hex') + '.part';
    const hash = crypto.createHash('sha256');
    let size = 0;
    const tap = new Transform({
      transform(chunk, _enc, cb) {
        hash.update(chunk);
        size += chunk.length;
        cb(null, chunk);
      },
    });
    try {
      await pipeline(Readable.fromWeb(res.body), tap, fs.createWriteStream(tmp));
    } catch (err) {
      fs.rmSync(tmp, { force: true });
      lastErr = err;
      continue;
    }
    const digest = hash.digest('hex');
    if (size !== entry.bytes || (entry.sha256 && digest !== entry.sha256)) {
      fs.rmSync(tmp, { force: true });
      lastErr = new Error('checksum mismatch for ' + entry.path);
      continue;
    }
    fs.rmSync(out, { force: true });
    fs.renameSync(tmp, out);
    return size;
  }
  throw new Error('persona5-assets: failed to download ' + entry.path + ': ' + (lastErr && lastErr.message));
}

function planTargets(items, destDir, opts) {
  // Deterministic names so re-running pull finds (and skips) the same files.
  const seen = new Set();
  const unique = (name) => {
    const ext = path.extname(name);
    const stem = name.slice(0, name.length - ext.length);
    let n = 2;
    let out = name;
    while (seen.has(out.toLowerCase())) out = stem + ' (' + n++ + ')' + ext;
    seen.add(out.toLowerCase());
    return out;
  };
  return items.map((a) => {
    const rel = a.path.replace(/^assets\//, '');
    if (a.type === 'model' && opts.extractModels) {
      const base = a.filename.replace(/\.zip$/i, '');
      const outDir = opts.flat ? path.join(destDir, unique(base)) : path.join(destDir, ...rel.split('/').slice(0, -1), base);
      return { entry: a, extractTo: outDir };
    }
    return { entry: a, out: opts.flat ? path.join(destDir, unique(a.filename)) : path.join(destDir, ...rel.split('/')) };
  });
}

const MARKER = '.persona5-assets.sha256';

/**
 * Download every asset matching `filter` from the private store into `dest`.
 * Layout matches the copy command: <dest>/art/..., <dest>/models/... (or flat).
 */
async function pull(list, filter, dest, opts = {}) {
  if (!dest) throw new Error('persona5-assets: pull needs a destination folder');
  const destDir = path.resolve(process.cwd(), String(dest));
  const items = list(filter || {});
  const o = { ...opts };
  const targets = planTargets(items, destDir, o);
  const result = { destDir, total: items.length, downloaded: 0, skipped: 0, extracted: 0, extractedFiles: 0, bytes: 0, failed: [], dryRun: !!o.dryRun };
  if (o.dryRun) {
    result.planned = targets.map((t) => ({ path: t.entry.path, to: t.out || t.extractTo }));
    return result;
  }
  if (!licenceKey(o)) throw new MissingKeyError();
  const concurrency = Math.max(1, Math.min(32, Number(o.concurrency) || 6));
  const progress = typeof o.onProgress === 'function' ? o.onProgress : null;
  let next = 0;
  let fatal = null;
  async function work() {
    while (next < targets.length && !fatal) {
      const t = targets[next++];
      const e = t.entry;
      let status;
      try {
        if (t.extractTo) {
          const marker = path.join(t.extractTo, MARKER);
          let have = '';
          try { have = fs.readFileSync(marker, 'utf8').trim(); } catch {}
          if (have && have === (e.sha256 || String(e.bytes))) {
            status = 'skipped';
            result.skipped++;
          } else {
            const tmpZip = path.join(os.tmpdir(), 'p5a-' + crypto.randomBytes(6).toString('hex') + '.zip');
            try {
              result.bytes += await download(e, tmpZip, o);
              result.extractedFiles += extractZip(tmpZip, t.extractTo);
              fs.writeFileSync(marker, e.sha256 || String(e.bytes));
            } finally {
              fs.rmSync(tmpZip, { force: true });
            }
            status = 'extracted';
            result.downloaded++;
            result.extracted++;
          }
        } else if (await fileMatches(t.out, e)) {
          status = 'skipped';
          result.skipped++;
        } else {
          result.bytes += await download(e, t.out, o);
          status = 'downloaded';
          result.downloaded++;
        }
      } catch (err) {
        if (err && (err.code === 'P5_BAD_KEY' || err.code === 'P5_NO_KEY')) { fatal = err; break; }
        status = 'failed';
        result.failed.push({ path: e.path, error: err.message });
      }
      if (progress) progress({ entry: e, status, done: result.downloaded + result.skipped + result.failed.length, total: targets.length });
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, targets.length || 1) }, work));
  if (fatal) throw fatal;
  return result;
}

/** Fetch the current manifest from the remote store (needs the key). */
async function fetchManifest(opts = {}) {
  const res = await fetch(manifestUrl(opts), { headers: authHeaders(opts) });
  if (res.status === 401) throw new Error('persona5-assets: the licence key was rejected (401). Check P5_ASSETS_KEY.');
  if (!res.ok) throw new Error('persona5-assets: HTTP ' + res.status + ' fetching manifest');
  return res.json();
}

module.exports = { DEFAULT_BASE_URL, MissingKeyError, fileUrl, manifestUrl, authHeaders, pull, fetchManifest, sha256File };
