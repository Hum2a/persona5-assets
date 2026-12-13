#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const pkg = require('../index.js');
const { extractZip } = require('../lib/zip');

const HELP = `persona5-assets - Persona 5 asset manifest + licence-gated downloader (personal use only)

Usage:
  persona5-assets list [filters] [--json] [--paths]
  persona5-assets pull <destDir> [filters] [--extract-models] [--flat] [--dry-run] [--key <key>] [--url <baseUrl>] [--concurrency <n>] [--quiet]
  persona5-assets copy <destDir> [filters] [--extract-models] [--flat] [--dry-run]   (needs a local asset cache)
  persona5-assets info <id|relativePath>
  persona5-assets games | characters | categories
  persona5-assets --help | --version

Filters: --type art|model  --game <name>  --character <name>  --category <name>  --platform <p>  --search <text>  [--exact]
Filters are case-insensitive and match whole words inside a value, e.g.
  --game "Persona 5 Royal"   --character joker   --category portraits
  --game "Persona 5" also matches "Persona 5 Royal" and the other titles; add --exact for strict equality.

pull downloads matching files from the private asset store into <destDir>/art/... and <destDir>/models/...
  Key:  P5_ASSETS_KEY env var (or --key). URL: P5_ASSETS_URL env var (or --url), default ${pkg.DEFAULT_BASE_URL}
  Files already present with a matching sha256 are skipped. Downloads run in parallel (default 6).
--extract-models unzips each matching model into <destDir>/models/<game folder>/<model name>/
--flat puts files directly in <destDir> (name clashes get a numeric suffix).
copy works like pull but reads from the local asset cache, writing <destDir>/art/... and <destDir>/models/...
`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      let key = a.slice(2);
      let val = true;
      const eq = key.indexOf('=');
      if (eq >= 0) { val = key.slice(eq + 1); key = key.slice(0, eq); }
      else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        const boolFlags = ['json', 'paths', 'extract-models', 'flat', 'dry-run', 'help', 'version', 'exact', 'quiet'];
        if (!boolFlags.includes(key)) val = argv[++i];
      }
      opts[key] = val;
    } else opts._.push(a);
  }
  return opts;
}

function filterFrom(opts) {
  const f = {};
  for (const k of ['type', 'game', 'character', 'category', 'platform', 'search']) {
    if (typeof opts[k] === 'string') f[k] = opts[k];
  }
  if (opts.exact) f.exact = true;
  return f;
}

function fmtBytes(n) {
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(1) + ' MB';
}

// ---------- commands ----------
function cmdList(opts) {
  const items = pkg.list(filterFrom(opts));
  if (opts.json) { console.log(JSON.stringify(items, null, 2)); return; }
  for (const a of items) {
    if (opts.paths) console.log(pkg.absolutePath(a));
    else console.log([a.id, a.type, a.game + (a.platform ? ' (' + a.platform + ')' : ''), a.category || '-', a.character || '-', a.width ? a.width + 'x' + a.height : fmtBytes(a.bytes)].join('	'));
  }
  console.error(items.length + ' asset(s)');
}

function uniqueName(dir, filename, seen) {
  let name = filename;
  const ext = path.extname(filename);
  const stem = filename.slice(0, filename.length - ext.length);
  let n = 2;
  while (seen.has(path.join(dir, name).toLowerCase()) || fs.existsSync(path.join(dir, name))) name = stem + ' (' + n++ + ')' + ext;
  seen.add(path.join(dir, name).toLowerCase());
  return name;
}

function cmdCopy(opts) {
  const dest = opts._[1];
  if (!dest) { console.error('copy: missing <destDir>\n\n' + HELP); process.exit(1); }
  const destDir = path.resolve(process.cwd(), dest);
  const items = pkg.list(filterFrom(opts));
  const missing = items.filter((a) => !pkg.hasLocalFile(a));
  if (missing.length && !opts['dry-run']) {
    console.error('copy: ' + missing.length + ' of ' + items.length + ' matching file(s) are not in the local cache (' + pkg.assetsDir + ').');
    console.error('The npm package does not include the asset files. Use "persona5-assets pull <destDir> ..." with P5_ASSETS_KEY set instead.');
    process.exit(1);
  }
  let copied = 0, extracted = 0, extractedFiles = 0;
  const seen = new Set();
  for (const a of items) {
    const src = pkg.absolutePath(a);
    const rel = a.path.replace(/^assets\//, '');
    if (a.type === 'model' && opts['extract-models']) {
      const parts = rel.split('/'); // models/<game folder>/<file>.zip
      const outDir = opts.flat
        ? path.join(destDir, uniqueName(destDir, a.filename.replace(/\.zip$/i, ''), seen))
        : path.join(destDir, ...parts.slice(0, -1), a.filename.replace(/\.zip$/i, ''));
      if (!opts['dry-run']) extractedFiles += extractZip(src, outDir);
      extracted++;
      continue;
    }
    const out = opts.flat ? path.join(destDir, uniqueName(destDir, a.filename, seen)) : path.join(destDir, ...rel.split('/'));
    if (!opts['dry-run']) {
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.copyFileSync(src, out);
    }
    copied++;
  }
  const verb = opts['dry-run'] ? 'Would copy' : 'Copied';
  console.log(verb + ' ' + copied + ' file(s) to ' + destDir + (extracted ? '; ' + (opts['dry-run'] ? 'would extract ' : 'extracted ') + extracted + ' model(s)' + (opts['dry-run'] ? '' : ' (' + extractedFiles + ' files)') : ''));
}

function cmdInfo(opts) {
  const q = opts._[1];
  const a = q && pkg.find(q);
  if (!a) { console.error('No asset matches "' + (q || '') + '"'); process.exit(1); }
  console.log(JSON.stringify({ ...a, local: pkg.hasLocalFile(a) ? pkg.absolutePath(a) : null, url: pkg.fileUrl(a) }, null, 2));
}

function summarize(key, opts) {
  const counts = new Map();
  for (const a of pkg.list(filterFrom(opts))) {
    const v = a[key] || '-';
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  [...counts.entries()].sort((x, y) => x[0].localeCompare(y[0])).forEach(([k, v]) => console.log(String(v).padStart(5) + '  ' + k));
}

async function cmdPull(opts) {
  const dest = opts._[1];
  if (!dest) { console.error('pull: missing <destDir>\n\n' + HELP); process.exit(1); }
  const o = {
    key: typeof opts.key === 'string' ? opts.key : undefined,
    baseUrl: typeof opts.url === 'string' ? opts.url : undefined,
    concurrency: opts.concurrency ? Number(opts.concurrency) : undefined,
    flat: !!opts.flat,
    extractModels: !!opts['extract-models'],
    dryRun: !!opts['dry-run'],
  };
  if (!o.dryRun && !(o.key || process.env.P5_ASSETS_KEY)) {
    console.error(new pkg.MissingKeyError().message);
    process.exit(2);
  }
  const quiet = !!opts.quiet;
  let lastPct = -1;
  o.onProgress = ({ done, total, status, entry }) => {
    if (quiet) return;
    if (status === 'failed') console.error('  failed: ' + entry.path);
    const pct = Math.floor((done / total) * 100);
    if (pct !== lastPct && (pct % 10 === 0 || done === total)) { lastPct = pct; console.error('  ' + done + '/' + total + ' (' + pct + '%)'); }
  };
  const r = await pkg.pull(filterFrom(opts), dest, o);
  if (r.dryRun) {
    if (!quiet) for (const p of r.planned) console.log(p.path + '  ->  ' + p.to);
    console.log('Would pull ' + r.total + ' file(s) into ' + r.destDir);
    return;
  }
  console.log('Pulled into ' + r.destDir + ': ' + r.downloaded + ' downloaded (' + fmtBytes(r.bytes) + '), ' + r.skipped + ' already up to date' + (r.extracted ? ', ' + r.extracted + ' model(s) extracted (' + r.extractedFiles + ' files)' : '') + (r.failed.length ? ', ' + r.failed.length + ' FAILED' : '') + ', ' + r.total + ' matched.');
  if (r.failed.length) {
    for (const f of r.failed) console.error('  ' + f.path + ': ' + f.error);
    process.exit(1);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const cmd = opts._[0];
  if (opts.version) { console.log(require('../package.json').version); return; }
  if (!cmd || opts.help || cmd === 'help') { console.log(HELP); return; }
  switch (cmd) {
    case 'list': return cmdList(opts);
    case 'copy': return cmdCopy(opts);
    case 'pull': return cmdPull(opts);
    case 'info': return cmdInfo(opts);
    case 'games': return summarize('game', opts);
    case 'characters': return summarize('character', opts);
    case 'categories': return summarize('category', opts);
    default:
      console.error('Unknown command: ' + cmd + '\n\n' + HELP);
      process.exit(1);
  }
}

main().catch((err) => { console.error(err && err.code === 'P5_NO_KEY' ? err.message : 'persona5-assets: ' + (err && err.message ? err.message.replace(/^persona5-assets: /, '') : err)); process.exit(err && err.code === 'P5_NO_KEY' ? 2 : 1); });
