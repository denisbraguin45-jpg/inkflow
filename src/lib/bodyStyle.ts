import type { Gender } from "./bodyParams";

/** Graus de abertura dos braços a partir da A-pose base (terminam ~18° abaixo da horizontal). */
export const OPEN_POSE_DEG = 38;

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Abre a pose base: gira os dois braços em torno do ombro para expor axilas,
 * parte interna dos braços e laterais do tronco. Os índices dos triângulos não
 * mudam, então as âncoras das tatuagens continuam válidas.
 * Posições em metros, pés em y = 0.
 */
export function applyOpenPose(
  positions: Float32Array,
  heightMeters: number,
  angleDeg = OPEN_POSE_DEG,
): Float32Array {
  const h = heightMeters;
  let shoulderX = 0;
  let fingerX = 0;
  let fingerY = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const x = Math.abs(positions[i]);
    const y = positions[i + 1];
    if (y > 0.82 * h && y < 0.87 * h && x > shoulderX) shoulderX = x;
    if (y > 0.5 * h && x > fingerX) {
      fingerX = x;
      fingerY = y;
    }
  }
  if (shoulderX <= 0 || fingerX <= 0) return positions;

  const pivotX = 0.95 * shoulderX;
  const pivotY = 0.842 * h;
  let dirX = fingerX - pivotX;
  let dirY = fingerY - pivotY;
  const len = Math.hypot(dirX, dirY) || 1;
  dirX /= len;
  dirY /= len;
  const perpX = -dirY;
  const perpY = dirX;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const out = new Float32Array(positions);
  for (let i = 0; i < positions.length; i += 3) {
    const x0 = positions[i];
    const y0 = positions[i + 1];
    const side = x0 < 0 ? -1 : 1;
    const ax = Math.abs(x0);
    const vx = ax - pivotX;
    const vy = y0 - pivotY;
    const along = vx * dirX + vy * dirY;
    const perp = vx * perpX + vy * perpY;
    const w =
      smoothstep(pivotX - 0.03 * h, pivotX + 0.02 * h, ax) *
      smoothstep(-0.03 * h, 0.03 * h, along) *
      (1 - smoothstep(0.038 * h, 0.07 * h, Math.abs(perp)));
    if (w <= 0) continue;
    const rx = pivotX + vx * cos - vy * sin;
    const ry = pivotY + vx * sin + vy * cos;
    out[i] = side * (ax + (rx - ax) * w);
    out[i + 1] = y0 + (ry - y0) * w;
  }
  return out;
}

export interface HairMeshData {
  positions: Float32Array;
  indices: Uint16Array;
}

/**
 * Gera o cabelo curto padrão a partir da cabeça do corpo já com morphs: copia
 * os vértices do couro cabeludo e empurra um pouco para fora pela normal.
 * A versão feminina leva um coque baixo na nuca. Nos dois casos pescoço,
 * ombros e costas ficam livres para tatuagem.
 */
export function buildHairCap(
  bodyPositions: Float32Array,
  bodyIndices: Uint16Array,
  heightMeters: number,
  gender: Gender,
): HairMeshData {
  const h = heightMeters;
  const n = bodyPositions.length / 3;
  const normals = new Float32Array(bodyPositions.length);
  for (let t = 0; t < bodyIndices.length; t += 3) {
    const a = bodyIndices[t] * 3;
    const b = bodyIndices[t + 1] * 3;
    const c = bodyIndices[t + 2] * 3;
    const ux = bodyPositions[b] - bodyPositions[a];
    const uy = bodyPositions[b + 1] - bodyPositions[a + 1];
    const uz = bodyPositions[b + 2] - bodyPositions[a + 2];
    const vx = bodyPositions[c] - bodyPositions[a];
    const vy = bodyPositions[c + 1] - bodyPositions[a + 1];
    const vz = bodyPositions[c + 2] - bodyPositions[a + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      normals[k] += nx;
      normals[k + 1] += ny;
      normals[k + 2] += nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const l = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    normals[i] /= l;
    normals[i + 1] /= l;
    normals[i + 2] /= l;
  }

  const isFemale = gender === "female";
  // linha do cabelo em frações da altura (u = x/h, v = y/h, w = z/h)
  const napeV = isFemale ? 0.888 : 0.902;
  const foreheadV = 0.962;
  const selected = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const u = bodyPositions[i * 3] / h;
    const v = bodyPositions[i * 3 + 1] / h;
    const w = bodyPositions[i * 3 + 2] / h;
    if (Math.abs(u) > 0.058 || w < -0.032 || w > 0.088 || v < 0.87) continue;
    let line = napeV + (foreheadV - napeV) * smoothstep(0, 0.062, w);
    line -= 0.016 * smoothstep(0.03, 0.058, Math.abs(u)) * smoothstep(0.005, 0.035, w);
    // mantém as orelhas livres
    if (v < 0.947 && Math.abs(u) > 0.0405 && w > -0.008 && w < 0.062) continue;
    if (v >= line) selected[i] = 1;
  }

  // peso de borda: a franja e a nuca encostam na pele em vez de flutuar
  const weights = new Float32Array(n);
  for (let i = 0; i < n; i++) if (selected[i]) weights[i] = 1;
  for (let t = 0; t < bodyIndices.length; t += 3) {
    const tri = [bodyIndices[t], bodyIndices[t + 1], bodyIndices[t + 2]];
    const selCount = tri.filter((i) => selected[i]).length;
    if (selCount === 1 || selCount === 2) {
      for (const i of tri) if (selected[i]) weights[i] = 0.25;
    }
  }
  for (let iter = 0; iter < 3; iter++) {
    const next = new Float32Array(weights);
    const sum = new Float32Array(n);
    const cnt = new Float32Array(n);
    for (let t = 0; t < bodyIndices.length; t += 3) {
      const tri = [bodyIndices[t], bodyIndices[t + 1], bodyIndices[t + 2]];
      if (tri.some((i) => !selected[i])) continue;
      for (const i of tri) {
        for (const j of tri) {
          if (j !== i) {
            sum[i] += weights[j];
            cnt[i]++;
          }
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (selected[i] && cnt[i]) next[i] = 0.5 * weights[i] + 0.5 * (sum[i] / cnt[i]);
    }
    weights.set(next);
  }

  const remap = new Int32Array(n).fill(-1);
  const hairPositions: number[] = [];
  let count = 0;
  const thickness = (isFemale ? 0.0105 : 0.0072) * h;
  for (let i = 0; i < n; i++) {
    if (!selected[i]) continue;
    remap[i] = count++;
    const w = weights[i];
    const off = thickness * w - 0.0025 * h * (1 - w);
    hairPositions.push(
      bodyPositions[i * 3] + normals[i * 3] * off,
      bodyPositions[i * 3 + 1] + normals[i * 3 + 1] * off,
      bodyPositions[i * 3 + 2] + normals[i * 3 + 2] * off,
    );
  }

  const hairIndices: number[] = [];
  for (let t = 0; t < bodyIndices.length; t += 3) {
    const a = bodyIndices[t];
    const b = bodyIndices[t + 1];
    const c = bodyIndices[t + 2];
    if (selected[a] && selected[b] && selected[c]) {
      hairIndices.push(remap[a], remap[b], remap[c]);
    }
  }

  if (isFemale) {
    // coque baixo na nuca, embutido no cabelo
    const bc = [0, 0.902 * h, -0.047 * h];
    const br = [0.036 * h, 0.032 * h, 0.03 * h];
    const seg = 16;
    const rings = 10;
    const base = count;
    for (let r = 0; r <= rings; r++) {
      const phi = (r / rings) * Math.PI;
      for (let s = 0; s < seg; s++) {
        const th = (s / seg) * Math.PI * 2;
        hairPositions.push(
          bc[0] + Math.sin(phi) * Math.cos(th) * br[0],
          bc[1] + Math.cos(phi) * br[1],
          bc[2] + Math.sin(phi) * Math.sin(th) * br[2],
        );
      }
    }
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < seg; s++) {
        const i0 = base + r * seg + s;
        const i1 = base + r * seg + ((s + 1) % seg);
        const i2 = base + (r + 1) * seg + s;
        const i3 = base + (r + 1) * seg + ((s + 1) % seg);
        hairIndices.push(i0, i2, i1, i1, i2, i3);
      }
    }
  }

  return { positions: new Float32Array(hairPositions), indices: Uint16Array.from(hairIndices) };
}
