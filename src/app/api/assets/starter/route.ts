import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { planFor } from "@/lib/plans";
import { ensureStarterAsset } from "@/lib/starterAssets";
import { STARTER_TATTOOS } from "@/lib/starterTattoos";

/** Adiciona modelos prontos do catálogo InkFlow à biblioteca do estúdio. */
export async function POST(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const studioId = ctx.studio.id;
  const body = await req.json().catch(() => ({}));
  const slugs: string[] = Array.isArray(body?.slugs)
    ? body.slugs.filter((s: unknown): s is string => typeof s === "string").slice(0, 200)
    : [];

  const targets = slugs.length > 0 ? STARTER_TATTOOS.filter((t) => slugs.includes(t.slug)) : STARTER_TATTOOS;
  if (targets.length === 0) return NextResponse.json({ error: "Nenhum modelo selecionado." }, { status: 400 });

  const plan = planFor(ctx.studio.plan);
  const existing = await prisma.tattooAsset.findMany({ where: { studioId }, select: { name: true, category: true } });
  const keys = new Set(existing.map((a) => `${a.category}\u0000${a.name}`));
  let count = existing.length;
  let added = 0;
  let skipped = 0;
  let limitReached = false;

  for (const starter of targets) {
    const key = `${starter.category}\u0000${starter.name}`;
    if (keys.has(key)) {
      skipped++;
      continue;
    }
    if (count >= plan.assets) {
      limitReached = true;
      break;
    }
    const asset = await ensureStarterAsset(studioId, starter);
    if (asset) {
      keys.add(key);
      count++;
      added++;
    }
  }

  return NextResponse.json({ ok: true, added, skipped, limitReached, total: STARTER_TATTOOS.length });
}
