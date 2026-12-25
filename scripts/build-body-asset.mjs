/**
 * Gera public/models/body.bin a partir do modelo MakeHuman/MPFB2 (CC0):
 * malha base com UV, morph targets de gênero/peso/musculatura/forma e os
 * proxies de cabelo (ponytail01 feminino, short02 masculino) e de olhos (high-poly).
 *
 * Formato IFBD versão 2 (little-endian):
 *   "IFBD" | u16 version | u16 targetCount | u16 hairCount | u16 eyeCount
 *   nomes dos targets (u8 len + utf8)
 *   u32 baseCount | u32 renderCount | u32 indexCount
 *   f32 base[baseCount*3]           posições base em metros
 *   u32 rvMap[renderCount]          vértice de render → vértice base
 *   f32 uv[renderCount*2]
 *   u16 indices[indexCount]         triângulos (índices de render)
 *   i16 targets[targetCount][baseCount*3]  (1 unidade = 0,01 mm)
 *   u32 len + json do cabelo feminino | u32 len + json do cabelo masculino
 *   u32 len + json dos olhos
 *
 * Uso: node scripts/build-body-asset.mjs
 * Fontes em .body-cache/ (base.obj e targets baixados automaticamente se
 * faltarem; proxies/ com os json de cabelo e olhos).
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const CACHE = path.join(ROOT, ".body-cache");
const OUT = path.join(ROOT, "public", "models", "body.bin");
const RAW = "https://raw.githubusercontent.com/makehumancommunity/mpfb2/master/src/mpfb/data";

const TARGET_DEFS = [
  ["base_female", "caucasian-female-young.target.gz", "targets/macrodetails"],
  ["base_male", "caucasian-male-young.target.gz", "targets/macrodetails"],
];
for (const g of ["female", "male"]) {
  for (const m of ["minmuscle", "averagemuscle", "maxmuscle"]) {
    for (const w of ["minweight", "averageweight", "maxweight"]) {
      const mi = m.replace("muscle", "").replace("average", "avg");
      const wi = w.replace("weight", "").replace("average", "avg");
      TARGET_DEFS.push([
        `u_${g}_${mi}_${wi}`,
        `universal-${g}-young-${m}-${w}.target.gz`,
        "targets/macrodetails",
      ]);
    }
  }
}

// Targets de forma (silhueta): deixam o corpo feminino mais curvilíneo e o
// masculino com formato em V (ombro largo, cintura estreita, peito e costas).
// Aplicados de forma aditiva e ponderada em src/lib/bodyMorph.ts.
const SHAPE_TARGETS = [
  // Feminino
  ["s_f_bust", "female-young-averagemuscle-averageweight-maxcup-maxfirmness.target.gz", "targets/breast"],
  ["s_f_bust_point", "breast-point-incr.target.gz", "targets/breast"],
  ["s_f_bust_up", "breast-trans-up.target.gz", "targets/breast"],
  ["s_f_waist", "measure-waist-circ-decr.target.gz", "targets/torso"],
  ["s_f_hip_width", "hip-scale-horiz-incr.target.gz", "targets/hip"],
  ["s_f_hip_round", "measure-hips-circ-incr.target.gz", "targets/torso"],
  ["s_f_glutes", "buttocks-volume-incr.target.gz", "targets/buttocks"],
  ["s_f_abdomen", "stomach-tone-incr.target.gz", "targets/stomach"],
  ["s_f_thigh_l", "l-upperleg-scale-horiz-incr.target.gz", "targets/legs"],
  ["s_f_thigh_r", "r-upperleg-scale-horiz-incr.target.gz", "targets/legs"],
  // Masculino
  ["s_m_vshape", "torso-vshape-incr.target.gz", "targets/torso"],
  ["s_m_shoulders", "measure-shoulder-dist-incr.target.gz", "targets/torso"],
  ["s_m_waist", "measure-waist-circ-decr.target.gz", "targets/torso"],
  ["s_m_pecs", "torso-muscle-pectoral-incr.target.gz", "targets/torso"],
  ["s_m_lats", "torso-muscle-dorsi-incr.target.gz", "targets/torso"],
  ["s_m_biceps_l", "l-upperarm-muscle-incr.target.gz", "targets/arms"],
  ["s_m_biceps_r", "r-upperarm-muscle-incr.target.gz", "targets/arms"],
  ["s_m_abdomen", "stomach-tone-incr.target.gz", "targets/stomach"],
  // Rosto: traços mais suaves e harmônicos
  ["s_f_cheeks", "l-cheek-volume-incr.target.gz", "targets/cheek"],
  ["s_f_cheeks_r", "r-cheek-volume-incr.target.gz", "targets/cheek"],
  ["s_f_cheek_bones", "l-cheek-bones-decr.target.gz", "targets/cheek"],
  ["s_f_cheek_bones_r", "r-cheek-bones-decr.target.gz", "targets/cheek"],
  ["s_f_head_soft", "head-fat-incr.target.gz", "targets/head"],
  ["s_f_jaw", "chin-width-decr.target.gz", "targets/chin"],
  ["s_f_chin", "chin-prominent-decr.target.gz", "targets/chin"],
  ["s_m_cheeks", "l-cheek-volume-incr.target.gz", "targets/cheek"],
  ["s_m_cheeks_r", "r-cheek-volume-incr.target.gz", "targets/cheek"],
  ["s_m_head_soft", "head-fat-incr.target.gz", "targets/head"],
  ["s_m_jaw", "chin-width-incr.target.gz", "targets/chin"],
  ["s_smile", "mouth-angles-up.target.gz", "targets/mouth"],
];
TARGET_DEFS.push(...SHAPE_TARGETS);

const HAIR_PROXIES = [
  ["female", "ponytail01.json"],
  ["male", "short02.json"],
];
const EYE_PROXY = "eye.json";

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

/**
 * Lê o base.obj: todos os vértices (base, inclui auxiliares de cabelo/olhos),
 * os UVs e as faces do grupo "body". Cada par único (v, vt) das faces vira um
 * vértice de render (mesma ordem de aparição), com rvMap e UV próprios.
 */
function parseBaseObj(objText) {
  const verts = [];
  const uvs = [];
  const faces = [];
  let group = "";
  for (const rawLine of objText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("g ")) {
      group = line.slice(2).trim();
    } else if (line.startsWith("v ")) {
      const a = line.split(/\s+/);
      verts.push([Number(a[1]), Number(a[2]), Number(a[3])]);
    } else if (line.startsWith("vt ")) {
      const a = line.split(/\s+/);
      uvs.push([Number(a[1]), Number(a[2])]);
    } else if (line.startsWith("f ") && group === "body") {
      faces.push(
        line
          .split(/\s+/)
          .slice(1)
          .map((t) => {
            const p = t.split("/");
            return [parseInt(p[0], 10) - 1, p[1] ? parseInt(p[1], 10) - 1 : -1];
          }),
      );
    }
  }
  if (!faces.length) throw new Error("Grupo 'body' não encontrado no base.obj");

  const basePositions = new Float32Array(verts.length * 3);
  verts.forEach((v, i) => {
    // decímetros → metros, Y para cima, frente +Z
    basePositions[i * 3] = v[0] * 0.1;
    basePositions[i * 3 + 1] = v[1] * 0.1;
    basePositions[i * 3 + 2] = v[2] * 0.1;
  });

  const renderIndex = new Map();
  const rvList = [];
  const uvList = [];
  const tri = [];
  const renderVert = (v, vt) => {
    const key = `${v}/${vt}`;
    let r = renderIndex.get(key);
    if (r === undefined) {
      r = rvList.length;
      renderIndex.set(key, r);
      rvList.push(v);
      uvList.push(uvs[vt] ? uvs[vt][0] : 0, uvs[vt] ? uvs[vt][1] : 0);
    }
    return r;
  };
  for (const f of faces) {
    const r = f.map(([v, vt]) => renderVert(v, vt));
    for (let i = 1; i + 1 < r.length; i++) tri.push(r[0], r[i], r[i + 1]);
  }
  if (rvList.length > 65535) throw new Error("Malha passa de 65535 vértices (Uint16)");
  return {
    baseCount: verts.length,
    basePositions,
    rvMap: Uint32Array.from(rvList),
    uv: Float32Array.from(uvList),
    indices: Uint16Array.from(tri),
  };
}

/** Lê um .target em texto (índice global do base.obj + delta em decímetros). */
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
  const mesh = parseBaseObj(fs.readFileSync(objPath, "utf8"));
  const QUANT = 1e-5; // 1 unidade Int16 = 0,01 mm

  const targets = [];
  for (const [name, file, rel] of TARGET_DEFS) {
    const p = await ensureFile(rel, file);
    const text = zlib.gunzipSync(fs.readFileSync(p)).toString("utf8");
    const { map, maxAbs } = parseTarget(text);
    if (maxAbs > 0.3) throw new Error(`Delta grande demais em ${name}: ${maxAbs} m`);
    const arr = new Int16Array(mesh.baseCount * 3);
    for (const [vi, d] of map) {
      if (vi < 0 || vi >= mesh.baseCount) continue;
      arr[vi * 3] = Math.max(-32767, Math.min(32767, Math.round(d[0] / QUANT)));
      arr[vi * 3 + 1] = Math.max(-32767, Math.min(32767, Math.round(d[1] / QUANT)));
      arr[vi * 3 + 2] = Math.max(-32767, Math.min(32767, Math.round(d[2] / QUANT)));
    }
    targets.push({ name, arr });
    console.log(`${name}: ${map.size} vértices afetados, delta máx ${(maxAbs * 100).toFixed(1)} cm`);
  }

  const proxyJson = (file) => {
    const p = path.join(CACHE, "proxies", file);
    if (!fs.existsSync(p)) throw new Error(`Proxy ausente: ${p}`);
    return Buffer.from(fs.readFileSync(p, "utf8").trim(), "utf8");
  };

  const chunks = [];
  const push = (b) => chunks.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength));

  const header = Buffer.alloc(12);
  header.write("IFBD", 0, "ascii");
  header.writeUInt16LE(2, 4); // versão
  header.writeUInt16LE(targets.length, 6);
  header.writeUInt16LE(HAIR_PROXIES.length, 8);
  header.writeUInt16LE(1, 10); // proxies de olhos
  push(header);

  for (const t of targets) {
    const nameBuf = Buffer.from(t.name, "utf8");
    push(Uint8Array.of(nameBuf.length));
    push(nameBuf);
  }

  const counts = Buffer.alloc(12);
  counts.writeUInt32LE(mesh.baseCount, 0);
  counts.writeUInt32LE(mesh.rvMap.length, 4);
  counts.writeUInt32LE(mesh.indices.length, 8);
  push(counts);
  push(mesh.basePositions);
  push(mesh.rvMap);
  push(mesh.uv);
  push(mesh.indices);
  for (const t of targets) push(t.arr);

  const pushJson = (buf) => {
    const len = Buffer.alloc(4);
    len.writeUInt32LE(buf.length, 0);
    push(len);
    push(buf);
  };
  for (const [, file] of HAIR_PROXIES) pushJson(proxyJson(file));
  pushJson(proxyJson(EYE_PROXY));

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
- Morph targets de forma (busto, cintura, quadril, glúteos, formato em V, peito, costas, rosto): https://github.com/makehumancommunity/mpfb2/tree/master/src/mpfb/data/targets
- Cabelos (ponytail01, short02) e olhos (high-poly): https://github.com/makehumancommunity/makehuman-assets
- Texturas de pele e de olhos: https://github.com/makehumancommunity/makehuman-assets (CC0)
- Licença CC0: https://creativecommons.org/publicdomain/zero/1.0/

Titulares originais na dedicação CC0 (setembro de 2020): Data Collection AB, Joel Palmius e
Jonas Hauquier (projeto MakeHuman).
`,
  );

  console.log(
    `OK ${OUT}: base ${mesh.baseCount} vértices, render ${mesh.rvMap.length} vértices / ${mesh.indices.length / 3} triângulos, ${targets.length} targets, ${(out.length / 1024 / 1024).toFixed(2)} MB`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
