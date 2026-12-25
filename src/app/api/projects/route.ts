import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { planFor } from "@/lib/plans";

export async function POST(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const studioId = ctx.studio.id;

  const plan = planFor(ctx.studio.plan);
  const active = await prisma.project.count({ where: { studioId, isArchived: false } });
  if (active >= plan.activeProjects) {
    return NextResponse.json(
      { error: `Limite do plano ${plan.label}: ${plan.activeProjects} projetos ativos.` },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 100) || "Novo projeto";
  let clientId: string | null = null;
  if (typeof body?.clientId === "string" && body.clientId) {
    const client = await prisma.client.findFirst({ where: { id: body.clientId, studioId } });
    if (!client) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 400 });
    clientId = client.id;
  }

  const project = await prisma.project.create({
    data: { studioId, name, clientId },
  });
  return NextResponse.json({ ok: true, id: project.id });
}
