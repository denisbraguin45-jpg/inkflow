import { randomUUID } from "node:crypto";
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

export async function uploadToDataUrl(relativePath: string, mime: string): Promise<string> {
  const bytes = await readUpload(relativePath);
  return `data:${mime};base64,${bytes.toString("base64")}`;
}

export function mimeFromFileName(fileName: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "svg") return "image/svg+xml";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  return "image/png";
}
