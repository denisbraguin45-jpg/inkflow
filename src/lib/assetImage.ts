import sharp from "sharp";

/**
 * Remove o fundo claro/branco de uma arte (PNG, JPG ou WebP) e devolve PNG transparente.
 * O preenchimento por inundação parte das bordas: só o fundo conectado à borda
 * vira transparência, então áreas claras dentro do desenho são preservadas.
 */

const BACKDROP_MIN = 205;
const BACKDROP_SPREAD = 40;
const FRINGE_MIN = 165;
const MAX_SIDE = 2048;

function stripWhite(data: Uint8Array, width: number, height: number): boolean {
  const total = width * height;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBackdrop = (idx: number) => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    if (data[o + 3] === 0) return false;
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    return min >= BACKDROP_MIN && max - min <= BACKDROP_SPREAD;
  };
  const push = (idx: number) => {
    if (bg[idx] || !isBackdrop(idx)) return;
    bg[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }
  if (tail === 0) return false;
  if (tail >= total) return false;

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) push(idx - 1);
    if (x < width - 1) push(idx + 1);
    if (y > 0) push(idx - width);
    if (y < height - 1) push(idx + width);
  }

  let changed = false;
  for (let idx = 0; idx < total; idx++) {
    const o = idx * 4;
    if (bg[idx]) {
      if (data[o + 3] !== 0) {
        data[o + 3] = 0;
        changed = true;
      }
      continue;
    }
    if (data[o + 3] === 0) continue;
    const min = Math.min(data[o], data[o + 1], data[o + 2]);
    const max = Math.max(data[o], data[o + 1], data[o + 2]);
    if (min <= FRINGE_MIN || max - min > BACKDROP_SPREAD + 24) continue;
    const x = idx % width;
    const y = (idx - x) / width;
    const touchesBg =
      (x > 0 && bg[idx - 1]) ||
      (x < width - 1 && bg[idx + 1]) ||
      (y > 0 && bg[idx - width]) ||
      (y < height - 1 && bg[idx + width]);
    if (touchesBg) {
      const alpha = Math.max(0, Math.min(255, Math.round(255 * ((BACKDROP_MIN - min) / (BACKDROP_MIN - FRINGE_MIN)))));
      if (alpha < data[o + 3]) {
        data[o + 3] = alpha;
        changed = true;
      }
    }
  }
  return changed;
}

export async function normalizeAssetImage(
  input: Uint8Array,
): Promise<{ bytes: Buffer; width: number; height: number; changed: boolean }> {
  const src = Buffer.isBuffer(input) ? input : Buffer.from(input);
  const meta = await sharp(src).metadata();
  const srcW = meta.width ?? 0;
  const srcH = meta.height ?? 0;
  if (!srcW || !srcH) throw new Error("Imagem inválida");

  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const { data, info } = await sharp(src)
    .rotate()
    .resize(width, height, { fit: "fill", withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const changed = stripWhite(data, info.width, info.height);
  if (!changed) {
    return { bytes: src, width: info.width, height: info.height, changed: false };
  }
  const bytes = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
  return { bytes, width: info.width, height: info.height, changed: true };
}
