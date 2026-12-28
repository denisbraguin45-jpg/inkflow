import { readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "./db";
import { starterByAssetId, type StarterTattoo } from "./starterTattoos";
import { saveUpload } from "./storage";

/**
 * Copia um modelo pronto do catálogo para a biblioteca do estúdio (tabela Upload + TattooAsset).
 * É idempotente: se o estúdio já tiver um desenho com o mesmo nome e categoria, reaproveita.
 */
export async function ensureStarterAsset(studioId: string, starter: StarterTattoo) {
  const existing = await prisma.tattooAsset.findFirst({
    where: { studioId, name: starter.name, category: starter.category },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;
  const bytes = await readFile(path.join(process.cwd(), "public", "tattoos", starter.file));
  const fileName = await saveUpload(studioId, bytes, "png");
  return prisma.tattooAsset.create({
    data: {
      studioId,
      name: starter.name,
      category: starter.category,
      fileName,
      mime: "image/png",
      size: bytes.length,
      width: starter.width,
      height: starter.height,
    },
  });
}

export async function ensureStarterAssetByAssetId(studioId: string, assetId: string) {
  const starter = starterByAssetId(assetId);
  if (!starter) return null;
  return ensureStarterAsset(studioId, starter);
}
