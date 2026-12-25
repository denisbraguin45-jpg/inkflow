import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { deleteUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const asset = await prisma.tattooAsset.findFirst({ where: { id, studioId: ctx.studio.id } });
  if (!asset) return NextResponse.json({ error: "Desenho não encontrado." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const data: { name?: string; category?: string; favorite?: boolean } = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim().slice(0, 80);
  if (typeof body.category === "string" && body.category.trim()) data.category = body.category.trim().slice(0, 40);
  if (typeof body.favorite === "boolean") data.favorite = body.favorite;
  const updated = await prisma.tattooAsset.update({ where: { id: asset.id }, data });
  return NextResponse.json({ ok: true, asset: { id: updated.id, name: updated.name, category: updated.category, favorite: updated.favorite } });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const asset = await prisma.tattooAsset.findFirst({ where: { id, studioId: ctx.studio.id } });
  if (!asset) return NextResponse.json({ error: "Desenho não encontrado." }, { status: 404 });
  const usedInProjects = await prisma.projectTattoo.count({ where: { assetId: asset.id, project: { studioId: ctx.studio.id } } });
  if (usedInProjects > 0) {
    return NextResponse.json(
      { error: "Este desenho está aplicado em um projeto. Remova-o do projeto antes de excluir." },
      { status: 409 },
    );
  }
  await prisma.tattooAsset.delete({ where: { id: asset.id } });
  await deleteUpload(asset.fileName);
  return NextResponse.json({ ok: true });
}
