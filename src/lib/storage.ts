import { randomUUID } from "node:crypto";
import { normalizeAssetImage } from "./assetImage";
import { prisma } from "./db";

/**
 * Uploads ficam no banco (tabela Upload) em vez do disco local, para funcionar
 * em ambientes serverless (Vercel) e também no desenvolvimento local.
 */
function cleanStudioId(studioId: string): string {
  const clean = studioId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!clean) throw new Error("studioId inválido");
  return clean;
}

export async function saveUpload(studioId: string, bytes: Uint8Array, ext: string): Promise<string> {
  const cleanExt = ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  const fileName = `${cleanStudioId(studioId)}/${randomUUID()}.${cleanExt}`;
  await prisma.upload.create({ data: { fileName, bytes: Buffer.from(bytes) } });
  return fileName;
}

export async function readUpload(relativePath: string): Promise<Buffer> {
  const row = await prisma.upload.findUnique({ where: { fileName: relativePath } });
  if (!row) throw new Error("Arquivo não encontrado");
  return Buffer.from(row.bytes);
}

export async function deleteUpload(relativePath: string): Promise<void> {
  try {
    await prisma.upload.deleteMany({ where: { fileName: relativePath } });
  } catch {
    /* arquivo já removido */
  }
}

type CachedAsset = { bytes: Buffer; mime: string };

const cacheHost = globalThis as unknown as { __inkflowAssetCache?: Map<string, Promise<CachedAsset>> };
const assetCache = (cacheHost.__inkflowAssetCache ??= new Map());

/**
 * Lê um upload para exibição no app. Arquivos com fundo branco (inclusive os
 * enviados antes desta regra) saem como PNG transparente, sem alterar o banco.
 */
export function readUploadAsset(relativePath: string, mime: string): Promise<CachedAsset> {
  if (mime === "image/svg+xml") return readUpload(relativePath).then((bytes) => ({ bytes, mime }));
  const key = `${relativePath}|${mime}`;
  const hit = assetCache.get(key);
  if (hit) return hit;
  const job = (async (): Promise<CachedAsset> => {
    const bytes = await readUpload(relativePath);
    try {
      const normalized = await normalizeAssetImage(bytes);
      if (normalized.changed) return { bytes: normalized.bytes, mime: "image/png" };
    } catch {
      /* arquivo inválido: devolve o original */
    }
    return { bytes, mime };
  })();
  assetCache.set(key, job);
  if (assetCache.size > 80) {
    const oldest = assetCache.keys().next().value;
    if (oldest) assetCache.delete(oldest);
  }
  job.catch(() => assetCache.delete(key));
  return job;
}

export async function uploadToDataUrl(relativePath: string, mime: string): Promise<string> {
  const asset = await readUploadAsset(relativePath, mime);
  return `data:${asset.mime};base64,${asset.bytes.toString("base64")}`;
}

export function mimeFromFileName(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "svg") return "image/svg+xml";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "image/png";
}
