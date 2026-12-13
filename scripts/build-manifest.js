#!/usr/bin/env node
// Walks assets/ and writes manifest.json. No dependencies.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const OUT = path.join(ROOT, 'manifest.json');
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp']);

function walk(dir, acc = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, acc);
    else if (ent.isFile()) acc.push(p);
  }
  return acc;
}

function slug(s) {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Read width/height from PNG / JPEG / GIF / BMP / WebP headers.
function imageSize(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(Math.min(fs.fstatSync(fd).size, 512 * 1024));
    fs.readSync(fd, buf, 0, buf.length, 0);
    // PNG
    if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    // GIF
    if (buf.length >= 10 && buf.toString('ascii', 0, 3) === 'GIF') {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    // BMP
    if (buf.length >= 26 && buf.toString('ascii', 0, 2) === 'BM') {
      return { width: buf.readInt32LE(18), height: Math.abs(buf.readInt32LE(22)) };
    }
    // WebP
    if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8L') {
        const b = buf.readUInt32LE(21);
        return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
      }
      if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    // JPEG
    if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const marker = buf[i + 1];
        if (marker === 0xff) { i++; continue; }
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
        const len = buf.readUInt16BE(i + 2);
        const isSOF = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isSOF) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
        i += 2 + len;
      }
    }
  } catch (_) {
    /* ignore */
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
  return null;
}

function describe(rel) {
  const parts = rel.split('/');
  const filename = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  const base = filename.replace(/\.[^.]+$/, '');

  if (dirs[0] === 'art') {
    const d = dirs.slice(1);
    let game = null, category = null, character = null;
    if (d[0] === 'Spin-offs') {
      game = d[1] || 'Spin-offs';
      category = d[2] || null;
      // Spin-off character folders are not split per character.
    } else {
      game = d[0] || null;
      if (d[1] === 'Characters') {
        character = d[2] || null;
        category = d[3] || 'Characters';
      } else {
        category = d[1] || null;
      }
    }
    return { type: 'art', game, category, character };
  }

  if (dirs[0] === 'models') {
    const folder = dirs[1] || '';
    const game = folder.replace(/\s*\((PS3|PS4|PC|Vita|Switch)\)\s*$/i, '').trim() || null;
    const platform = (folder.match(/\((PS3|PS4|PC|Vita|Switch)\)\s*$/i) || [])[1] || null;
    let category = null, character = base;
    const idx = base.indexOf(' - ');
    if (idx > 0) {
      const left = base.slice(0, idx).trim();
      const right = base.slice(idx + 3).trim();
      // "<group> - <subject>" when the left side names a category group.
      if (/characters?|personas?|shadows?|locations?|content|npcs?/i.test(left)) {
        category = left.replace(/_/g, ' / ').replace(/\s*\/\s*/g, ' / ');
        character = right.replace(/_/g, ' / ').replace(/(\s*\/\s*)+/g, ' / ').replace(/^(\s*\/\s*)+|(\s*\/\s*)+$/g, '').trim();
      } else {
        character = left;
        category = 'Outfits';
      }
    }
    return { type: 'model', game, platform, category, character, outfit: category === 'Outfits' ? base.slice(idx + 3).trim() : undefined };
  }

  return { type: 'other', game: null, category: null, character: null };
}

function main() {
  const files = walk(ASSETS).sort((a, b) => a.localeCompare(b));
  const entries = [];
  const used = new Map();
  const skipped = [];
  for (const file of files) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    const ext = path.extname(file).toLowerCase();
    const info = describe(path.relative(ASSETS, file).split(path.sep).join('/'));
    if (info.type === 'other' || (info.type === 'art' && !IMAGE_EXT.has(ext)) || (info.type === 'model' && ext !== '.zip')) {
      skipped.push(rel);
      continue;
    }
    const relNoExt = rel.replace(/\.[^.]+$/, '');
    let id = slug(relNoExt.replace(/^assets\//, ''));
    if (used.has(id)) {
      const n = used.get(id) + 1;
      used.set(id, n);
      id = id + '-' + n;
    } else used.set(id, 1);
    const stat = fs.statSync(file);
    const e = {
      id,
      type: info.type,
      game: info.game,
      category: info.category,
      character: info.character,
      filename: path.basename(file),
      path: rel,
      bytes: stat.size,
      sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    };
    if (info.platform) e.platform = info.platform;
    if (info.outfit) e.outfit = info.outfit;
    if (info.type === 'art') {
      const dim = imageSize(file);
      if (dim) { e.width = dim.width; e.height = dim.height; }
    }
    entries.push(e);
  }
  const manifest = {
    name: '@hum2a/persona5-assets',
    generatedAt: new Date().toISOString(),
    notice: 'All assets (c) ATLUS / SEGA / P-Studio. Personal use only. Do not publish or redistribute.',
    count: entries.length,
    extraFiles: skipped,
    assets: entries,
  };
  fs.writeFileSync(OUT, JSON.stringify(manifest, null, 2) + '\n');
  const byType = {};
  for (const e of entries) byType[e.type] = (byType[e.type] || 0) + 1;
  const noDims = entries.filter((e) => e.type === 'art' && e.width == null).length;
  console.log('Wrote ' + OUT);
  console.log('Entries: ' + entries.length + ' ' + JSON.stringify(byType));
  console.log('Art without dimensions: ' + noDims);
  if (skipped.length) console.log('Non-asset files (listed in extraFiles): ' + skipped.join(', '));
}

main();
