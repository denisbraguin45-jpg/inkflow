import type { BodyParams } from "./bodyParams";

/** Malha base + morph targets quantizados (Int16, 1 unidade = 0,01 mm). */
export interface MorphMeshData {
  baseCount: number;
  /** Posições dos vértices base (inclui auxiliares de cabelo/olhos), em metros. */
  base: Float32Array;
  /** Vértice de render → vértice base (separa UVs na costura). */
  rvMap: Uint32Array;
  /** UV por vértice de render. */
  uv: Float32Array;
  /** Triângulos (índices de render). */
  indices: Uint16Array;
  /** Targets indexados pelos vértices base. */
  targets: Record<string, Int16Array>;
}

/** Proxy MakeHuman (cabelo/olhos) encaixado na malha base. */
export interface ProxyData {
  /** [v1, v2, v3, w1, w2, w3, dx, dy, dz] por vértice do proxy. */
  fit: number[][];
  /** Eixos de referência: [vértice a, vértice b, distância em dm]. */
  scale: Record<"x" | "y" | "z", [number, number, number]>;
  /** Vértice de render do proxy → vértice do fit. */
  map: number[];
  uv: number[];
  quads: number[];
}

export interface BodyData {
  body: MorphMeshData;
  hair: { female: ProxyData; male: ProxyData };
  eye: ProxyData;
}

export const MORPH_QUANT = 1e-5;

/** Lê public/models/body.bin (gerado por scripts/build-body-asset.mjs). */
export function parseBodyBin(buffer: ArrayBuffer): BodyData {
  const dv = new DataView(buffer);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "IFBD") throw new Error("Arquivo do corpo inválido.");
  const version = dv.getUint16(4, true);
  if (version !== 2) throw new Error("Versão do arquivo do corpo não suportada.");
  const targetCount = dv.getUint16(6, true);
  const hairCount = dv.getUint16(8, true);
  const eyeCount = dv.getUint16(10, true);
  let off = 12;

  const decoder = new TextDecoder();
  const names: string[] = [];
  for (let i = 0; i < targetCount; i++) {
    const len = dv.getUint8(off);
    off += 1;
    names.push(decoder.decode(new Uint8Array(buffer, off, len)));
    off += len;
  }

  const baseCount = dv.getUint32(off, true);
  const renderCount = dv.getUint32(off + 4, true);
  const indexCount = dv.getUint32(off + 8, true);
  off += 12;
  const base = new Float32Array(buffer.slice(off, off + baseCount * 12));
  off += baseCount * 12;
  const rvMap = new Uint32Array(buffer.slice(off, off + renderCount * 4));
  off += renderCount * 4;
  const uv = new Float32Array(buffer.slice(off, off + renderCount * 8));
  off += renderCount * 8;
  const indices = new Uint16Array(buffer.slice(off, off + indexCount * 2));
  off += indexCount * 2;
  const targets: Record<string, Int16Array> = {};
  for (const name of names) {
    targets[name] = new Int16Array(buffer.slice(off, off + baseCount * 6));
    off += baseCount * 6;
  }

  const readProxy = (): ProxyData => {
    const len = dv.getUint32(off, true);
    off += 4;
    const text = decoder.decode(new Uint8Array(buffer, off, len));
    off += len;
    const p = JSON.parse(text) as ProxyData;
    return { fit: p.fit, scale: p.scale, map: p.map, uv: p.uv, quads: p.quads };
  };
  const hair: ProxyData[] = [];
  for (let i = 0; i < hairCount; i++) hair.push(readProxy());
  const eyes: ProxyData[] = [];
  for (let i = 0; i < eyeCount; i++) eyes.push(readProxy());
  if (!hair[0] || !hair[1] || !eyes[0]) throw new Error("Arquivo do corpo incompleto.");

  return {
    body: { baseCount, base, rvMap, uv, indices, targets },
    hair: { female: hair[0], male: hair[1] },
    eye: eyes[0],
  };
}

const LEVELS = ["min", "avg", "max"] as const;

function gridWeights(value: number): { i: number; w: number }[] {
  const t = Math.min(1, Math.max(0, value));
  if (t <= 0.5) {
    return [
      { i: 0, w: 1 - 2 * t },
      { i: 1, w: 2 * t },
    ];
  }
  return [
    { i: 1, w: 2 - 2 * t },
    { i: 2, w: 2 * t - 1 },
  ];
}

/**
 * Targets de forma (silhueta) por gênero. Feminino: busto bem discreto,
 * cintura marcada, quadril e glúteos mais cheios, coxas suaves. Masculino:
 * formato em V, ombros largos, peito e costas definidos. Pesos entre 0 e 1.
 */
export const FEMALE_SHAPE: { name: string; weight: number }[] = [
  { name: "s_f_bust", weight: 0.08 },
  { name: "s_f_bust_point", weight: 0.03 },
  { name: "s_f_bust_up", weight: 0.02 },
  { name: "s_f_waist", weight: 0.34 },
  { name: "s_f_hip_width", weight: 0.2 },
  { name: "s_f_hip_round", weight: 0.36 },
  { name: "s_f_glutes", weight: 0.42 },
  { name: "s_f_abdomen", weight: 0.3 },
  { name: "s_f_thigh_l", weight: 0.18 },
  { name: "s_f_thigh_r", weight: 0.18 },
  { name: "s_f_cheeks", weight: 0.42 },
  { name: "s_f_cheeks_r", weight: 0.42 },
  { name: "s_f_cheek_bones", weight: 0.32 },
  { name: "s_f_cheek_bones_r", weight: 0.32 },
  { name: "s_f_head_soft", weight: 0.26 },
  { name: "s_f_jaw", weight: 0.4 },
  { name: "s_f_chin", weight: 0.22 },
  { name: "s_smile", weight: 0.3 },
];

export const MALE_SHAPE: { name: string; weight: number }[] = [
  { name: "s_m_vshape", weight: 0.46 },
  { name: "s_m_shoulders", weight: 0.16 },
  { name: "s_m_waist", weight: 0.3 },
  { name: "s_m_pecs", weight: 0.5 },
  { name: "s_m_lats", weight: 0.45 },
  { name: "s_m_biceps_l", weight: 0.5 },
  { name: "s_m_biceps_r", weight: 0.5 },
  { name: "s_m_abdomen", weight: 0.45 },
  { name: "s_m_cheeks", weight: 0.3 },
  { name: "s_m_cheeks_r", weight: 0.3 },
  { name: "s_m_head_soft", weight: 0.14 },
  { name: "s_m_jaw", weight: 0.28 },
  { name: "s_smile", weight: 0.18 },
];

/** Pesos dos morph targets: base de gênero + grade bilinear 3×3 de musculatura × peso + forma. */
export function morphWeights(body: BodyParams): { name: string; weight: number }[] {
  const g = body.gender === "male" ? "male" : "female";
  const muscleW = gridWeights(body.muscle);
  const massW = gridWeights(body.mass);
  const out: { name: string; weight: number }[] = [{ name: `base_${g}`, weight: 1 }];
  for (const m of muscleW) {
    for (const w of massW) {
      if (m.w <= 0 || w.w <= 0) continue;
      out.push({ name: `u_${g}_${LEVELS[m.i]}_${LEVELS[w.i]}`, weight: m.w * w.w });
    }
  }
  // A forma acompanha o gênero e diminui um pouco em corpos muito cheios.
  const shapeScale = 1 - 0.25 * Math.max(0, body.mass - 0.6) / 0.4;
  const shape = g === "male" ? MALE_SHAPE : FEMALE_SHAPE;
  for (const s of shape) out.push({ name: s.name, weight: s.weight * shapeScale });
  return out;
}

function applyTargets(out: Float32Array, mesh: MorphMeshData, weights: { name: string; weight: number }[]) {
  out.set(mesh.base);
  const active = weights
    .map((w) => ({ arr: mesh.targets[w.name], k: w.weight * MORPH_QUANT }))
    .filter((w): w is { arr: Int16Array; k: number } => !!w.arr && w.k !== 0);
  if (!active.length) return;
  for (const t of active) {
    for (let i = 0; i < out.length; i++) out[i] += t.arr[i] * t.k;
  }
}

/**
 * Gera as posições do corpo com morphs aplicados e normalizadas para a altura
 * escolhida (em cm), com os pés em y = 0. Escala uniforme.
 * `body` são as posições de render (com UV) e `base` os vértices base (usados
 * para encaixar os proxies de cabelo e olhos).
 */
export function computeMorph(data: BodyData, body: BodyParams): { body: Float32Array; base: Float32Array } {
  const mesh = data.body;
  const weights = morphWeights(body);
  const base = new Float32Array(mesh.baseCount * 3);
  applyTargets(base, mesh, weights);

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < mesh.rvMap.length; i++) {
    const y = base[mesh.rvMap[i] * 3 + 1];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const rawHeight = Math.max(1e-4, maxY - minY);
  const scale = body.heightCm / 100 / rawHeight;
  for (let i = 0; i < base.length; i += 3) {
    base[i] *= scale;
    base[i + 1] = (base[i + 1] - minY) * scale;
    base[i + 2] *= scale;
  }

  const out = new Float32Array(mesh.rvMap.length * 3);
  for (let i = 0; i < mesh.rvMap.length; i++) {
    const s = mesh.rvMap[i] * 3;
    out[i * 3] = base[s];
    out[i * 3 + 1] = base[s + 1];
    out[i * 3 + 2] = base[s + 2];
  }
  return { body: out, base };
}
