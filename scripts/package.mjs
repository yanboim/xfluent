/**
 * Zero-dependency Chrome Web Store release packager.
 * Produces dist/xfluent-v<version>.zip with POSIX forward-slash paths,
 * containing ONLY runtime extension files (manifest.json, icons/, src/).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const version = manifest.version || '1.0.0';

const INCLUDE_PATHS = ['manifest.json', 'icons', 'src'];

function collectFiles(entry) {
  const full = path.join(root, entry);
  const stat = fs.statSync(full);
  if (stat.isFile()) return [entry];
  const results = [];
  for (const name of fs.readdirSync(full)) {
    if (name.startsWith('.') || name === 'Thumbs.db' || name.endsWith('.svg')) continue;
    results.push(...collectFiles(path.join(entry, name)));
  }
  return results;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const yr = Math.max(1980, date.getFullYear()) - 1980;
  const dosDate = (yr << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  return { dosDate, dosTime };
}

function createZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const rel of files) {
    const abs = path.join(root, rel);
    const posixName = rel.split(path.sep).join('/');
    const nameBuf = Buffer.from(posixName, 'utf8');
    const raw = fs.readFileSync(abs);
    const compressed = zlib.deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);
    const { dosDate, dosTime } = dosDateTime(fs.statSync(abs).mtime);

    // Local file header (30 bytes + name)
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    localParts.push(local, nameBuf, compressed);

    // Central directory header (46 bytes + name)
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8); // UTF-8 flag
    central.writeUInt16LE(8, 10); // deflate
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30); // extra
    central.writeUInt16LE(0, 32); // comment
    central.writeUInt16LE(0, 34); // disk
    central.writeUInt16LE(0, 36); // internal attrs
    central.writeUInt32LE(0, 38); // external attrs
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

const files = INCLUDE_PATHS.flatMap(collectFiles).sort();
const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const outFile = path.join(distDir, `xfluent-v${version}.zip`);
const zipBuffer = createZip(files);
fs.writeFileSync(outFile, zipBuffer);

console.log(`Built Chrome Web Store package: ${path.relative(root, outFile)}`);
console.log(`Files included (${files.length}):`);
for (const f of files) {
  console.log(`  - ${f.split(path.sep).join('/')}`);
}
console.log(`Total ZIP size: ${(zipBuffer.length / 1024).toFixed(1)} KB`);
