import { NextResponse, type NextRequest } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { appBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { COMPLEXITY_LABELS, settingsFromRow } from "@/lib/pricing";
import {
  buildQuoteSnapshot,
  newQuoteToken,
  normalizeQuoteFields,
  priceQuote,
} from "@/lib/snapshotServer";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const studioId = ctx.studio.id;

  const project = await prisma.project.findFirst({
    where: { id, studioId },
    include: { tattoos: { include: { asset: true } }, client: true },
  });
  if (!project) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const fields = normalizeQuoteFields(body?.quote ?? body ?? {});
  const settings = settingsFromRow(ctx.studio.priceSettings);
  const priced = priceQuote(settings, fields);
  const token = newQuoteToken();

  const snapshot = await buildQuoteSnapshot({
    studio: { name: ctx.studio.name, whatsapp: ctx.studio.whatsapp },
    clientName: project.client?.name ?? "Cliente",
    project,
    quote: {
      region: fields.region,
      dimensions: fields.dimensions,
      style: fields.style,
      complexity: fields.complexity,
      hours: fields.hours,
      sessions: fields.sessions,
      notes: fields.notes,
      validUntil: fields.validUntil,
      price: priced.finalPrice,
      hourlyRate: settings.hourlyRate,
    },
  });

  const data = {
    studioId,
    projectId: project.id,
    clientId: project.clientId,
    token,
    status: "SENT",
    region: fields.region,
    dimensions: fields.dimensions,
    style: fields.style,
    complexity: fields.complexity,
    hours: fields.hours,
    sessions: fields.sessions,
    hourlyRate: settings.hourlyRate,
    minPrice: settings.minPrice,
    complexityFactor: priced.factors.complexityFactor,
    styleFactor: priced.factors.styleFactor,
    regionFactor: priced.factors.regionFactor,
    computedPrice: priced.computedPrice,
    finalPrice: priced.finalPrice,
    notes: fields.notes,
    validUntil: fields.validUntil,
    changeMessage: null,
    decidedAt: null,
    sentAt: new Date(),
    snapshotJson: JSON.stringify(snapshot),
  };

  const latest = await prisma.quote.findFirst({
    where: { studioId, projectId: project.id },
    orderBy: { createdAt: "desc" },
  });
  const quote = latest
    ? await prisma.quote.update({ where: { id: latest.id }, data })
    : await prisma.quote.create({ data });

  const baseUrl = appBaseUrl(req.nextUrl.origin);
  return NextResponse.json({
    ok: true,
    quote: { id: quote.id, token: quote.token, url: `${baseUrl}/q/${quote.token}`, status: quote.status },
  });
}
