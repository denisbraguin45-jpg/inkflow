import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { MAX_UPLOAD_BYTES, planFor } from "@/lib/plans";
import { saveUpload } from "@/lib/storage";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function POST(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const studioId = ctx.studio.id;

  const count = await prisma.tattooAsset.count({ where: { studioId } });
  const plan = planFor(ctx.studio.plan);
  if (count >= plan.assets) {
    return NextResponse.json(
      { error: `Limite do plano ${plan.label}: ${plan.assets} desenhos na biblioteca.` },
      { status: 403 },
    );
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Selecione uma imagem PNG ou JPG." }, { status: 400 });
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Formato aceito: PNG ou JPG." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "O arquivo passa de 10 MB." }, { status: 400 });
  }
  if (file.size === 0) return NextResponse.json({ error: "Arquivo vazio." }, { status: 400 });

  const name = String(form.get("name") ?? "").trim().slice(0, 80) || "Desenho sem nome";
  const category = String(form.get("category") ?? "").trim().slice(0, 40) || "Sem categoria";
  const width = Math.max(0, Math.min(10000, Math.round(Number(form.get("width") ?? 0) || 0)));
  const height = Math.max(0, Math.min(10000, Math.round(Number(form.get("height") ?? 0) || 0)));

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
  const fileName = await saveUpload(studioId, bytes, ext);
  const asset = await prisma.tattooAsset.create({
    data: {
      studioId,
      name,
      category,
      fileName,
      mime: file.type,
      size: bytes.byteLength,
      width,
      height,
    },
  });
  return NextResponse.json({
    ok: true,
    asset: {
      id: asset.id,
      name: asset.name,
      category: asset.category,
      favorite: asset.favorite,
      mime: asset.mime,
      width: asset.width,
      height: asset.height,
    },
  });
}
