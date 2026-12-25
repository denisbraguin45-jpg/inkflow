import { NextResponse, type NextRequest } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { appBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { DEMO_QUOTE_TOKEN, DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { COMPLEXITY_LABELS } from "@/lib/pricing";
import { buildQuoteSnapshot, newQuoteToken } from "@/lib/snapshotServer";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const studioId = ctx.studio.id;

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");

  const quote = await prisma.quote.findFirst({ where: { id, studioId } });
  if (!quote) return NextResponse.json({ error: "Orçamento não encontrado." }, { status: 404 });
  if (quote.token === DEMO_QUOTE_TOKEN) {
    return NextResponse.json(
      { error: "O link de demonstração não pode ser alterado nem revogado." },
      { status: 403 },
    );
  }

  if (action === "revoke") {
    await prisma.quote.update({ where: { id: quote.id }, data: { status: "REVOKED" } });
    return NextResponse.json({ ok: true, status: "REVOKED" });
  }

  if (action === "regenerate") {
    const project = await prisma.project.findFirst({
      where: { id: quote.projectId, studioId },
      include: { tattoos: { include: { asset: true } }, client: true },
    });
    if (!project) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });

    const token = newQuoteToken();
    const snapshot = await buildQuoteSnapshot({
      studio: { name: ctx.studio.name, whatsapp: ctx.studio.whatsapp },
      clientName: project.client?.name ?? "Cliente",
      project,
      quote: {
        region: quote.region,
        dimensions: quote.dimensions,
        style: quote.style,
        complexity: quote.complexity,
        hours: quote.hours,
        sessions: quote.sessions,
        notes: quote.notes,
        validUntil: quote.validUntil,
        price: quote.finalPrice,
        hourlyRate: quote.hourlyRate,
      },
    });
    await prisma.quote.update({
      where: { id: quote.id },
      data: {
        token,
        status: "SENT",
        snapshotJson: JSON.stringify(snapshot),
        changeMessage: null,
        decidedAt: null,
        sentAt: new Date(),
      },
    });
    const baseUrl = appBaseUrl(req.nextUrl.origin);
    return NextResponse.json({ ok: true, token, url: `${baseUrl}/q/${token}`, status: "SENT" });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const deleted = await prisma.quote.deleteMany({ where: { id, studioId: ctx.studio.id } });
  if (deleted.count === 0) return NextResponse.json({ error: "Orçamento não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
