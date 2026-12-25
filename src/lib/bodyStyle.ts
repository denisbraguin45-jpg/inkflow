import type { ProxyData } from "./bodyMorph";

/** Graus de rotação dos braços a partir da A-pose base. O valor padrão deixa os braços a ~35° do tronco. */
export const NATURAL_POSE_DEG = 2;
export const OPEN_POSE_DEG = 38;

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Gira os dois braços em torno do ombro. O padrão negativo abaixa os braços ao
 * lado do corpo (pose de estúdio, como numa foto de catálogo); um ângulo
 * positivo abre os braços para expor axilas. Os índices dos triângulos não
 * mudam, então as âncoras das tatuagens continuam válidas.
 * Posições em metros, pés em y = 0.
 */
export function applyOpenPose(
  positions: Float32Array,
  heightMeters: number,
  angleDeg = NATURAL_POSE_DEG,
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

export interface ProxyMeshData {
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
}

/**
 * Encaixa um proxy MakeHuman (cabelo ou olhos) na malha base já morphada e
 * normalizada (metros, pés em y = 0). Cada vértice do proxy é a interpolação
 * baricêntrica de três vértices base + um deslocamento proporcional ao tamanho
 * da cabeça (referências do proxy estão em decímetros).
 */
export function fitProxy(proxy: ProxyData, base: Float32Array): ProxyMeshData {
  const s = [1, 1, 1];
  (["x", "y", "z"] as const).forEach((axis, k) => {
    const [a, b, ref] = proxy.scale[axis];
    s[k] = Math.abs(base[a * 3 + k] - base[b * 3 + k]) / (ref * 0.1);
  });
  const fit = proxy.fit;
  const fitted = new Float32Array(fit.length * 3);
  for (let i = 0; i < fit.length; i++) {
    const [v1, v2, v3, w1, w2, w3, dx, dy, dz] = fit[i];
    const d = [dx * s[0] * 0.1, dy * s[1] * 0.1, dz * s[2] * 0.1];
    for (let k = 0; k < 3; k++) {
      fitted[i * 3 + k] =
        w1 * base[v1 * 3 + k] + w2 * base[v2 * 3 + k] + w3 * base[v3 * 3 + k] + d[k];
    }
  }
  const map = proxy.map;
  const positions = new Float32Array(map.length * 3);
  for (let i = 0; i < map.length; i++) {
    const src = map[i] * 3;
    positions[i * 3] = fitted[src];
    positions[i * 3 + 1] = fitted[src + 1];
    positions[i * 3 + 2] = fitted[src + 2];
  }
  const q = proxy.quads;
  const indices = new Uint16Array((q.length / 4) * 6);
  for (let qi = 0, ti = 0; qi < q.length; qi += 4) {
    indices[ti++] = q[qi];
    indices[ti++] = q[qi + 1];
    indices[ti++] = q[qi + 2];
    indices[ti++] = q[qi];
    indices[ti++] = q[qi + 2];
    indices[ti++] = q[qi + 3];
  }
  return { positions, uvs: Float32Array.from(proxy.uv), indices };
}
