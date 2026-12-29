import { readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { readUploadAsset } from "@/lib/storage";
import type { QuoteSnapshot } from "@/lib/types";

type Ctx = { params: Promise<{ token: string }> };

const WIDTH = 1200;
const HEIGHT = 630;

/**
 * Imagem de prévia do link público (og:image): arte da primeira tatuagem
 * centralizada em fundo claro, sempre em PNG (WhatsApp e redes não aceitam SVG).
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { token } = await params;
  const quote = await prisma.quote.findUnique({ where: { token } });
  let art: Buffer | null = null;
  try {
    const snapshot = quote?.snapshotJson ? (JSON.parse(quote.snapshotJson) as QuoteSnapshot) : null;
    for (const t of snapshot?.tattoos ?? []) {
      if (!t.assetId) continue;
      const asset = await prisma.tattooAsset.findUnique({ where: { id: t.assetId } });
      if (!asset) continue;
      art = (await readUploadAsset(asset.fileName, asset.mime)).bytes;
      break;
    }
  } catch {
    art = null;
  }

  let png: Buffer | null = null;
  if (art) {
    try {
      const resized = await sharp(art, { density: 160 })
        .resize(940, 540, {
          fit: "contain",
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        })
        .png()
        .toBuffer();
      png = await sharp({
        create: {
          width: WIDTH,
          height: HEIGHT,
          channels: 4,
          background: { r: 0xf3, g: 0xee, b: 0xe6, alpha: 1 },
        },
      })
        .composite([{ input: resized, gravity: "center" }])
        .png()
        .toBuffer();
    } catch {
      png = null;
    }
  }
  if (!png) {
    try {
      png = readFileSync(path.join(process.cwd(), "public", "icon-512.png"));
    } catch {
      png = null;
    }
  }
  if (!png) return new Response("Não encontrado", { status: 404 });
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(png.length),
      "Cache-Control": "public, max-age=3600",
    },
  });
}
