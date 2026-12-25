import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { DEFAULT_PRICE_SETTINGS } from "@/lib/pricing";

function record(value: unknown, fallback: Record<string, number>): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { ...fallback };
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const key = String(k).trim().slice(0, 60);
    const n = Number(v);
    if (key && Number.isFinite(n) && n >= 0 && n <= 100) out[key] = n;
  }
  return Object.keys(out).length ? out : { ...fallback };
}

function positive(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export async function PUT(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "Informe o nome do estúdio." }, { status: 400 });
  const whatsapp = String(body?.whatsapp ?? "").trim().slice(0, 30);

  const complexity = record(body?.complexity, DEFAULT_PRICE_SETTINGS.complexity);
  const styles = record(body?.styles, DEFAULT_PRICE_SETTINGS.styles);
  const regions = record(body?.regions, DEFAULT_PRICE_SETTINGS.regions);
  const hourlyRate = positive(body?.hourlyRate, DEFAULT_PRICE_SETTINGS.hourlyRate);
  const minPrice = positive(body?.minPrice, DEFAULT_PRICE_SETTINGS.minPrice);

  await prisma.$transaction([
    prisma.studio.update({ where: { id: ctx.studio.id }, data: { name, whatsapp } }),
    prisma.priceSettings.upsert({
      where: { studioId: ctx.studio.id },
      update: {
        hourlyRate,
        minPrice,
        complexityJson: JSON.stringify(complexity),
        styleJson: JSON.stringify(styles),
        regionJson: JSON.stringify(regions),
      },
      create: {
        studioId: ctx.studio.id,
        hourlyRate,
        minPrice,
        complexityJson: JSON.stringify(complexity),
        styleJson: JSON.stringify(styles),
        regionJson: JSON.stringify(regions),
      },
    }),
  ]);
  return NextResponse.json({ ok: true });
}
