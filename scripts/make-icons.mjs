// Gera os ícones do INKFLOW (PNG e favicon.ico) sem dependências externas.
// Uso: node scripts/make-icons.mjs
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const BG = [14, 13, 12];
const COPPER = [224, 163, 90];
const CREAM = [245, 239, 230];

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function sample(u, v) {
  // Quadrado arredondado escuro.
  const rr = 0.24;
  const dx = Math.abs(u) - (0.5 - rr);
  const dy = Math.abs(v) - (0.5 - rr);
  const dist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - rr;
  if (dist > 0) return [0, 0, 0, 0];
  const r = Math.hypot(u, v);
  if (r < 0.065) return [...CREAM, 255];
  if (r > 0.16 && r < 0.27) return [...COPPER, 255];
  return [...BG, 255];
}

function render(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const off = 0.5 / size;
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (const sy of [0, 0.5]) {
        for (const sx of [0, 0.5]) {
          const u = (x + sx + off) / size - 0.5;
          const v = (y + sy + off) / size - 0.5;
          const c = sample(u, v);
          r += c[0] * c[3];
          g += c[1] * c[3];
          b += c[2] * c[3];
          a += c[3];
        }
      }
      const p = row + 1 + x * 4;
      if (a > 0) {
        raw[p] = Math.round(r / a);
        raw[p + 1] = Math.round(g / a);
        raw[p + 2] = Math.round(b / a);
        raw[p + 3] = Math.round(a / 4);
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function ico(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry[0] = size >= 256 ? 0 : size;
  entry[1] = size >= 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png]);
}

const root = process.cwd();
const pub = path.join(root, "public");
const app = path.join(root, "src", "app");
mkdirSync(pub, { recursive: true });
mkdirSync(app, { recursive: true });

writeFileSync(path.join(pub, "icon-192.png"), render(192));
writeFileSync(path.join(pub, "icon-512.png"), render(512));
writeFileSync(path.join(pub, "apple-touch-icon.png"), render(180));
writeFileSync(path.join(app, "favicon.ico"), ico(render(64), 64));
console.log("Ícones gerados em public/ e src/app/favicon.ico");
