import type { BodyParams } from "./bodyParams";

/** Dados da malha base + morph targets quantizados (Int16, 1 unidade = 0,01 mm). */
export interface MorphMeshData {
  positions: Float32Array; // metros, Y para cima, pés no zero, frente +Z
  indices: Uint16Array;
  targets: Record<string, Int16Array>;
}

export interface BodyData {
  body: MorphMeshData;
  hair: MorphMeshData;
}

export const MORPH_QUANT = 1e-5;

/** Lê public/models/body.bin (gerado por scripts/build-body-asset.mjs). */
export function parseBodyBin(buffer: ArrayBuffer): BodyData {
  const dv = new DataView(buffer);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "IFBD") throw new Error("Arquivo do corpo inválido.");
  const version = dv.getUint16(4, true);
  if (version !== 1) throw new Error("Versão do arquivo do corpo não suportada.");
  const meshCount = dv.getUint16(6, true);
  const targetCount = dv.getUint16(8, true);
  let off = 12;

  const names: string[] = [];
  const decoder = new TextDecoder();
  for (let i = 0; i < targetCount; i++) {
    const len = dv.getUint8(off);
    off += 1;
    names.push(decoder.decode(new Uint8Array(buffer, off, len)));
    off += len;
  }

  const meshes: MorphMeshData[] = [];
  for (let m = 0; m < meshCount; m++) {
    const vertexCount = dv.getUint32(off, true);
    const indexCount = dv.getUint32(off + 4, true);
    off += 8;
    const positions = new Float32Array(buffer.slice(off, off + vertexCount * 12));
    off += vertexCount * 12;
    const indices = new Uint16Array(buffer.slice(off, off + indexCount * 2));
    off += indexCount * 2;
    const targets: Record<string, Int16Array> = {};
    for (const name of names) {
      targets[name] = new Int16Array(buffer.slice(off, off + vertexCount * 6));
      off += vertexCount * 6;
    }
    meshes.push({ positions, indices, targets });
  }
  if (!meshes[0] || !meshes[1]) throw new Error("Arquivo do corpo incompleto.");
  return { body: meshes[0], hair: meshes[1] };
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

/** Pesos dos morph targets: base de gênero + grade bilinear 3×3 de musculatura × peso. */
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
  return out;
}

function applyTargets(out: Float32Array, mesh: MorphMeshData, weights: { name: string; weight: number }[]) {
  out.set(mesh.positions);
  const active = weights
    .map((w) => ({ arr: mesh.targets[w.name], k: w.weight * MORPH_QUANT }))
    .filter((w): w is { arr: Int16Array; k: number } => !!w.arr && w.k !== 0);
  if (!active.length) return;
  for (let i = 0; i < out.length; i += 3) {
    let dx = 0;
    let dy = 0;
    let dz = 0;
    for (const t of active) {
      dx += t.arr[i] * t.k;
      dy += t.arr[i + 1] * t.k;
      dz += t.arr[i + 2] * t.k;
    }
    out[i] += dx;
    out[i + 1] += dy;
    out[i + 2] += dz;
  }
}

/**
 * Gera as posições do corpo e do cabelo com morphs aplicados e normalizadas para
 * a altura escolhida (em cm), com os pés em y = 0. Escala uniforme.
 */
export function computeMorph(data: BodyData, body: BodyParams): { body: Float32Array; hair: Float32Array } {
  const weights = morphWeights(body);
  const bodyOut = new Float32Array(data.body.positions.length);
  const hairOut = new Float32Array(data.hair.positions.length);
  applyTargets(bodyOut, data.body, weights);
  applyTargets(hairOut, data.hair, weights);

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 1; i < bodyOut.length; i += 3) {
    const y = bodyOut[i];
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const rawHeight = Math.max(1e-4, maxY - minY);
  const scale = body.heightCm / 100 / rawHeight;
  for (const arr of [bodyOut, hairOut]) {
    for (let i = 0; i < arr.length; i += 3) {
      arr[i] *= scale;
      arr[i + 1] = (arr[i + 1] - minY) * scale;
      arr[i + 2] *= scale;
    }
  }
  return { body: bodyOut, hair: hairOut };
}
