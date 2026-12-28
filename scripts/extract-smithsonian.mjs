// Recorta desenhos individuais das folhas de "Tattoo Flash" do Smithsonian
// American Art Museum (CC0 1.0), remove o papel amarelado e fragmentos soltos.
// Entrada: folhas em JPEG (SAAM-1998.84.50A..F) em um diretório local.
// Uso: node scripts/extract-smithsonian.mjs <dir-das-folhas> <dir-de-saida>
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const inDir = process.argv[2];
const outDir = process.argv[3];
if (!inDir || !outDir) {
  console.error("Uso: node scripts/extract-smithsonian.mjs <dir-das-folhas> <dir-de-saida>");
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

// sheet + região em fração [x0, y0, x1, y1] + nome do arquivo final.
const ITEMS = [
  { id: "borboleta-vintage", sheet: "A", box: [0.49, 0.05, 0.96, 0.46] },
  { id: "navio-vela", sheet: "A", box: [0.38, 0.39, 0.60, 0.94] },
  { id: "aguia-ancora", sheet: "A", box: [0.60, 0.42, 0.94, 0.95] },
  { id: "rosa-old-school", sheet: "C", box: [0.37, 0.40, 0.68, 0.99] },
  { id: "borboleta-vermelha", sheet: "C", box: [0.06, 0.06, 0.37, 0.38] },
  { id: "andorinha-friends", sheet: "C", box: [0.06, 0.39, 0.37, 0.87] },
  { id: "cruz-pai", sheet: "C", box: [0.40, 0.06, 0.64, 0.43] },
  { id: "rosto-glamour", sheet: "E", box: [0.28, 0.05, 0.70, 0.96] },
  { id: "coracao-escudo", sheet: "E", box: [0.05, 0.10, 0.29, 0.44] },
  { id: "ancora-usn", sheet: "E", box: [0.61, 0.46, 0.93, 0.94] },
  { id: "cavalo-old-school", sheet: "F", box: [0.07, 0.56, 0.47, 0.94] },
  { id: "aguia-uniao", sheet: "D", box: [0.03, 0.37, 0.96, 0.93] },
];

const isPaper = (r, g, b) =>
  r > 160 && g > 140 && b > 60 && r - b > 22 && g - b > 8 && !(r > 120 && g < 110);

const sheets = {};
async function loadSheet(letter) {
  if (sheets[letter]) return sheets[letter];
  const img = sharp(path.join(inDir, `SAAM-${letter}.jpg`));
  const meta = await img.metadata();
  sheets[letter] = { path: path.join(inDir, `SAAM-${letter}.jpg`), w: meta.width, h: meta.height };
  return sheets[letter];
}

const report = [];
for (const item of ITEMS) {
  const sheet = await loadSheet(item.sheet);
  const x0 = Math.round(item.box[0] * sheet.w);
  const y0 = Math.round(item.box[1] * sheet.h);
  const w = Math.round((item.box[2] - item.box[0]) * sheet.w);
  const h = Math.round((item.box[3] - item.box[1]) * sheet.h);
  const { data, info } = await sharp(sheet.path)
    .extract({ left: x0, top: y0, width: w, height: h })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ww = info.width;
  const hh = info.height;
  const n = ww * hh;
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const push = (i) => {
    if (bg[i]) return;
    const o = i * 4;
    if (isPaper(data[o], data[o + 1], data[o + 2])) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  };
  for (let x = 0; x < ww; x++) {
    push(x);
    push((hh - 1) * ww + x);
  }
  for (let y = 0; y < hh; y++) {
    push(y * ww);
    push(y * ww + ww - 1);
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % ww;
    const y = (i - x) / ww;
    if (x > 0) push(i - 1);
    if (x < ww - 1) push(i + 1);
    if (y > 0) push(i - ww);
    if (y < hh - 1) push(i + ww);
  }
  // Componentes 8-conectados de tinta; mantém os grandes que não tocam a borda.
  const comp = new Int32Array(n).fill(-1);
  const comps = [];
  const stack = new Int32Array(n);
  for (let start = 0; start < n; start++) {
    if (bg[start] || comp[start] !== -1) continue;
    const cid = comps.length;
    let sp = 0;
    stack[sp++] = start;
    comp[start] = cid;
    let area = 0;
    let minX = ww, maxX = 0, minY = hh, maxY = 0;
    let touches = false;
    while (sp > 0) {
      const i = stack[--sp];
      area++;
      const x = i % ww;
      const y = (i - x) / ww;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || y === 0 || x === ww - 1 || y === hh - 1) touches = true;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= ww || ny >= hh) continue;
          const j = ny * ww + nx;
          if (bg[j] || comp[j] !== -1) continue;
          comp[j] = cid;
          stack[sp++] = j;
        }
      }
    }
    comps.push({ area, minX, maxX, minY, maxY, touches });
  }
  const minArea = Math.max(400, n * 0.002);
  const keep = comps.map((c) => c.area >= minArea && !c.touches);
  if (!keep.some(Boolean)) {
    console.error("descartado (sem componente válido):", item.id);
    continue;
  }
  let bx0 = ww, by0 = hh, bx1 = 0, by1 = 0;
  for (let i = 0; i < n; i++) {
    const c = comp[i];
    if (c === -1 || keep[c]) {
      if (c === -1 || bg[i]) continue;
      const x = i % ww;
      const y = (i - x) / ww;
      if (x < bx0) bx0 = x;
      if (x > bx1) bx1 = x;
      if (y < by0) by0 = y;
      if (y > by1) by1 = y;
    }
  }
  for (let i = 0; i < n; i++) {
    const c = comp[i];
    if (c === -1 || keep[c]) {
      if (c === -1) data[i * 4 + 3] = 0;
      continue;
    }
    data[i * 4 + 3] = 0;
  }
  const pad = Math.round(Math.max(bx1 - bx0, by1 - by0) * 0.05);
  const left = Math.max(0, bx0 - pad);
  const top = Math.max(0, by0 - pad);
  const right = Math.min(ww, bx1 + pad + 1);
  const bottom = Math.min(hh, by1 + pad + 1);
  const out = await sharp(data, { raw: { width: ww, height: hh, channels: 4 } })
    .extract({ left, top, width: right - left, height: bottom - top })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const file = `${item.id}.png`;
  writeFileSync(path.join(outDir, file), out);
  const fin = await sharp(out).metadata();
  report.push({ id: item.id, file, sheet: `SAAM-1998.84.50${item.sheet}`, width: fin.width, height: fin.height });
  console.log("ok", item.id, fin.width, fin.height, out.length);
}
writeFileSync(path.join(outDir, "raw-smithsonian.json"), JSON.stringify(report, null, 2));
