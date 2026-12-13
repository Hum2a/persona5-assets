'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// ---------- minimal ZIP reader (stored + deflate), Node built-ins only ----------
function readZipEntries(buf) {
  // Find End Of Central Directory record (scan backwards, max comment 64KB).
  let eocd = -1;
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not a zip file (EOCD not found)');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || off === 0xffffffff) throw new Error('ZIP64 archives are not supported by the built-in extractor');
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('corrupt central directory');
    const flags = buf.readUInt16LE(off + 8);
    const method = buf.readUInt16LE(off + 10);
    const compSize = buf.readUInt32LE(off + 20);
    const uncompSize = buf.readUInt32LE(off + 24);
    const nameLen = buf.readUInt16LE(off + 28);
    const extraLen = buf.readUInt16LE(off + 30);
    const commentLen = buf.readUInt16LE(off + 32);
    const localOff = buf.readUInt32LE(off + 42);
    const name = buf.toString(flags & 0x800 ? 'utf8' : 'utf8', off + 46, off + 46 + nameLen);
    entries.push({ name, method, compSize, uncompSize, localOff, flags });
    off += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function safeJoin(base, rel) {
  const target = path.resolve(base, rel);
  const b = path.resolve(base);
  if (target !== b && !target.startsWith(b + path.sep)) throw new Error('unsafe path in zip: ' + rel);
  return target;
}

function extractZip(zipFileOrBuffer, destDir) {
  const buf = Buffer.isBuffer(zipFileOrBuffer) ? zipFileOrBuffer : fs.readFileSync(zipFileOrBuffer);
  const entries = readZipEntries(buf);
  let files = 0;
  for (const e of entries) {
    const name = e.name.split(String.fromCharCode(92)).join('/');
    const out = safeJoin(destDir, name);
    if (name.endsWith('/')) { fs.mkdirSync(out, { recursive: true }); continue; }
    if (e.flags & 0x1) throw new Error('encrypted zip entry: ' + name);
    const lh = e.localOff;
    if (buf.readUInt32LE(lh) !== 0x04034b50) throw new Error('corrupt local header: ' + name);
    const dataStart = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28);
    const data = buf.subarray(dataStart, dataStart + e.compSize);
    let content;
    if (e.method === 0) content = data;
    else if (e.method === 8) content = zlib.inflateRawSync(data);
    else throw new Error('unsupported compression method ' + e.method + ' in ' + name);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, content);
    files++;
  }
  return files;
}

module.exports = { readZipEntries, extractZip };
