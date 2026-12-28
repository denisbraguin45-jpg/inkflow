import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { normalizeBody } from "@/lib/bodyParams";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { MAX_TATTOOS_PER_PROJECT } from "@/lib/plans";
import { ensureStarterAssetByAssetId } from "@/lib/starterAssets";

type Ctx = { params: Promise<{ id: string }> };

function finite(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export async function PUT(req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const studioId = ctx.studio.id;

  const project = await prisma.project.findFirst({ where: { id, studioId } });
  if (!project) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 100) || project.name;

  let clientId: string | null = null;
  if (typeof body?.clientId === "string" && body.clientId) {
    const client = await prisma.client.findFirst({ where: { id: body.clientId, studioId } });
    if (!client) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 400 });
    clientId = client.id;
  }

  const bp = normalizeBody(body?.body ?? {});
  const rawTattoos: unknown[] = Array.isArray(body?.tattoos) ? body.tattoos : [];
  if (rawTattoos.length > MAX_TATTOOS_PER_PROJECT) {
    return NextResponse.json(
      { error: `O MVP aceita até ${MAX_TATTOOS_PER_PROJECT} tatuagens por projeto.` },
      { status: 400 },
    );
  }

  const assetIds = [
    ...new Set(
      rawTattoos
        .map((t) => (t && typeof t === "object" ? (t as Record<string, unknown>).assetId : null))
        .filter((v): v is string => typeof v === "string" && v.length > 0),
    ),
  ];
  const assets = await prisma.tattooAsset.findMany({ where: { studioId, id: { in: assetIds } } });
  const assetMap = new Map<string, { id: string; name: string }>(assets.map((a) => [a.id, a]));
  // Modelos prontos (starter:slug) viram um desenho real do estúdio na primeira vez que o projeto é salvo.
  for (const assetId of assetIds) {
    if (assetId.startsWith("starter:") && !assetMap.has(assetId)) {
      const materialized = await ensureStarterAssetByAssetId(studioId, assetId);
      if (materialized) assetMap.set(assetId, materialized);
    }
  }
  const usedIds = new Set<string>();

  const tattoos: {
    id: string;
    projectId: string;
    assetId: string;
    assetName: string;
    sortOrder: number;
    faceIndex: number;
    baryU: number;
    baryV: number;
    baryW: number;
    widthCm: number;
    heightCm: number;
    rotation: number;
    tilt: number;
    opacity: number;
    visible: boolean;
  }[] = [];

  for (const item of rawTattoos) {
    if (!item || typeof item !== "object") continue;
    const t = item as Record<string, unknown>;
    const asset = typeof t.assetId === "string" ? assetMap.get(t.assetId) : undefined;
    if (!asset) continue;
    const faceIndex = Math.round(finite(t.faceIndex, -1));
    if (faceIndex < 0 || faceIndex > 200000) continue;
    let tattooId = typeof t.id === "string" && t.id.length > 0 && t.id.length <= 64 ? t.id : crypto.randomUUID();
    if (usedIds.has(tattooId)) tattooId = crypto.randomUUID();
    usedIds.add(tattooId);
    tattoos.push({
      id: tattooId,
      projectId: id,
      assetId: asset.id,
      assetName: asset.name,
      sortOrder: Math.round(clamp(finite(t.sortOrder, tattoos.length + 1), 0, 100)),
      faceIndex,
      baryU: clamp(finite(t.baryU, 0), -3, 4),
      baryV: clamp(finite(t.baryV, 0), -3, 4),
      baryW: clamp(finite(t.baryW, 1), -3, 4),
      widthCm: clamp(finite(t.widthCm, 10), 1, 60),
      heightCm: clamp(finite(t.heightCm, 10), 1, 60),
      rotation: clamp(finite(t.rotation, 0), -180, 180),
      tilt: clamp(finite(t.tilt, 0), -75, 75),
      opacity: clamp(finite(t.opacity, 1), 0.1, 1),
      visible: t.visible !== false,
    });
  }

  await prisma.$transaction([
    prisma.project.update({
      where: { id: project.id },
      data: {
        name,
        clientId,
        bodyGender: bp.gender,
        bodyPreset: bp.preset,
        bodyMass: bp.mass,
        bodyMuscle: bp.muscle,
        heightCm: bp.heightCm,
        skinTone: bp.skinTone,
      },
    }),
    prisma.projectTattoo.deleteMany({ where: { projectId: project.id } }),
    prisma.projectTattoo.createMany({ data: tattoos }),
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const { id } = await params;
  const deleted = await prisma.project.deleteMany({ where: { id, studioId: ctx.studio.id } });
  if (deleted.count === 0) return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
