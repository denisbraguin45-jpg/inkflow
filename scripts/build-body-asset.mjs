/**
 * Gera public/models/body.bin a partir da malha base MakeHuman/MPFB2 (CC0) e dos
 * morph targets de gênero, peso e musculatura.
 *
 * Fontes (CC0 1.0):
 *   https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data/3dobjs/base.obj
 *   https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data/targets/macrodetails
 *
 * Uso: node scripts/build-body-asset.mjs
 * Os arquivos originais ficam em .body-cache/ (baixados automaticamente se faltarem).
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const CACHE = path.join(ROOT, ".body-cache");
const OUT = path.join(ROOT, "public", "models", "body.bin");
const RAW = "https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data";

const TARGET_DEFS = [
  ["base_female", "caucasian-female-young.target.gz"],
  ["base_male", "caucasian-male-young.target.gz"],
];
for (const g of ["female", "male"]) {
  for (const m of ["minmuscle", "averagemuscle", "maxmuscle"]) {
    for (const w of ["minweight", "averageweight", "maxweight"]) {
      const mi = m.replace("muscle", "").replace("average", "avg");
      const wi = w.replace("weight", "").replace("average", "avg");
      TARGET_DEFS.push([
        `u_${g}_${mi}_${wi}`,
        `universal-${g}-young-${m}-${w}.target.gz`,
      ]);
    }
  }
}

async function ensureFile(rel, file) {
  fs.mkdirSync(CACHE, { recursive: true });
  const dest = path.join(CACHE, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  const url = `${RAW}/${rel}/${file}`;
  console.log("baixando", url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Falha ao baixar ${url}: ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return dest;
}

function parseObj(objText) {
  const verts = [];
  const groups = new Map();
  let current = "";
  for (const rawLine of objText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("g ")) {
      current = line.slice(2).trim();
      continue;
    }
    if (line.startsWith("v ")) {
      const a = line.split(/\s+/);
      verts.push([Number(a[1]), Number(a[2]), Number(a[3])]);
    } else if (line.startsWith("f ")) {
      if (!groups.has(current)) groups.set(current, []);
      groups.get(current).push(line.split(/\s+/).slice(1).map((t) => parseInt(t.split("/")[0], 10) - 1));
    }
  }
  return { verts, groups };
}

function buildMesh(verts, faces, baseMinY) {
  // Converte para metros, Y para cima, pés no zero, frente +Z.
  const used = [...new Set(faces.flat())].sort((a, b) => a - b);
  const remap = new Map(used.map((orig, i) => [orig, i]));
  const positions = new Float32Array(used.length * 3);
  used.forEach((orig, i) => {
    const v = verts[orig];
    positions[i * 3] = v[0] * 0.1;
    positions[i * 3 + 1] = (v[1] - baseMinY) * 0.1;
    positions[i * 3 + 2] = v[2] * 0.1;
  });
  const tri = [];
  for (const f of faces) {
    for (let i = 1; i + 1 < f.length; i++) {
      tri.push(remap.get(f[0]), remap.get(f[i]), remap.get(f[i + 1]));
    }
  }
  if (used.length > 65535) throw new Error("Malha passa de 65535 vértices (Uint16)");
  return { used, positions, indices: Uint16Array.from(tri) };
}

function parseTarget(text) {
  const map = new Map();
  let maxAbs = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const a = line.split(/\s+/);
    if (a.length < 4) continue;
    const idx = Number(a[0]);
    const dx = Number(a[1]) * 0.1;
    const dy = Number(a[2]) * 0.1;
    const dz = Number(a[3]) * 0.1;
    if (![idx, dx, dy, dz].every(Number.isFinite)) continue;
    map.set(idx, [dx, dy, dz]);
    maxAbs = Math.max(maxAbs, Math.abs(dx), Math.abs(dy), Math.abs(dz));
  }
  return { map, maxAbs };
}

async function main() {
  const objPath = await ensureFile("3dobjs", "base.obj");
  const { verts, groups } = parseObj(fs.readFileSync(objPath, "utf8"));
  const bodyFaces = groups.get("body") ?? [];
  const hairFaces = groups.get("helper-hair") ?? [];
  if (!bodyFaces.length) throw new Error("Grupo 'body' não encontrado no base.obj");

  const baseMinY = Math.min(...bodyFaces.flat().map((i) => verts[i][1]));
  const body = buildMesh(verts, bodyFaces, baseMinY);
  const hair = buildMesh(verts, hairFaces, baseMinY);

  const targets = [];
  const QUANT = 1e-5; // 1 unidade Int16 = 0,01 mm
  for (const [name, file] of TARGET_DEFS) {
    const p = await ensureFile("targets/macrodetails", file);
    const text = zlib.gunzipSync(fs.readFileSync(p)).toString("utf8");
    const { map, maxAbs } = parseTarget(text);
    if (maxAbs > 3.2) throw new Error(`Delta grande demais em ${name}: ${maxAbs}`);
    const encode = (mesh) => {
      const arr = new Int16Array(mesh.used.length * 3);
      mesh.used.forEach((orig, i) => {
        const d = map.get(orig);
        if (!d) return;
        arr[i * 3] = Math.max(-32767, Math.min(32767, Math.round(d[0] / QUANT)));
        arr[i * 3 + 1] = Math.max(-32767, Math.min(32767, Math.round(d[1] / QUANT)));
        arr[i * 3 + 2] = Math.max(-32767, Math.min(32767, Math.round(d[2] / QUANT)));
      });
      return arr;
    };
    targets.push({ name, body: encode(body), hair: encode(hair) });
    console.log(`${name}: ${map.size} vértices afetados, delta máx ${(maxAbs * 100).toFixed(1)} cm`);
  }

  const chunks = [];
  const push = (b) => chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength));

  const header = Buffer.alloc(12);
  header.write("IFBD", 0, "ascii");
  header.writeUInt16LE(1, 4); // versão
  header.writeUInt16LE(2, 6); // 2 malhas: corpo + cabelo
  header.writeUInt16LE(targets.length, 8);
  header.writeUInt16LE(0, 10);
  push(header);

  for (const t of targets) {
    const nameBuf = Buffer.from(t.name, "utf8");
    push(Uint8Array.of(nameBuf.length));
    push(nameBuf);
  }

  for (const mesh of [body, hair]) {
    const head = Buffer.alloc(8);
    head.writeUInt32LE(mesh.used.length, 0);
    head.writeUInt32LE(mesh.indices.length, 4);
    push(head);
    push(mesh.positions);
    push(mesh.indices);
    for (const t of targets) {
      push(mesh === body ? t.body : t.hair);
    }
  }

  const out = Buffer.concat(chunks);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, out);

  fs.writeFileSync(
    path.join(ROOT, "public", "models", "LICENSE.md"),
    `# Modelo do corpo — licença e origem

Arquivo \`body.bin\` gerado por \`scripts/build-body-asset.mjs\` a partir dos assets
abertos do MakeHuman / MPFB2, liberados em **CC0 1.0 Universal** (domínio público):

- Malha base hm08: https://github.com/makehumancommunity/mpfb2/blob/master/src/mpfb/data/3dobjs/base.obj
- Morph targets de gênero, peso e musculatura: https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data/targets/macrodetails
- Licença CC0: https://creativecommons.org/publicdomain/zero/1.0/

Titulares originais na dedicação CC0 (setembro de 2020): Data Collection AB, Joel Palmius e
Jonas Hauquier (projeto MakeHuman).
`,
  );

  console.log(
    `OK ${OUT}: corpo ${body.used.length} vértices / ${body.indices.length / 3} triângulos, cabelo ${hair.used.length} vértices, ${targets.length} targets, ${(out.length / 1024 / 1024).toFixed(2)} MB`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
