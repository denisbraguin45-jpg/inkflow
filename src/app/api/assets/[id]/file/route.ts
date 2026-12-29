import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readUploadAsset } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return new Response("Não autenticado", { status: 401 });
  const { id } = await params;
  const asset = await prisma.tattooAsset.findFirst({ where: { id, studioId: ctx.studio.id } });
  if (!asset) return new Response("Não encontrado", { status: 404 });
  try {
    const file = await readUploadAsset(asset.fileName, asset.mime);
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.bytes.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return new Response("Arquivo não encontrado", { status: 404 });
  }
}
