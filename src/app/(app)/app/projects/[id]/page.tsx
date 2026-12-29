import { notFound } from "next/navigation";
import { requireStudio } from "@/lib/auth";
import { appBaseUrl } from "@/lib/baseUrl";
import { normalizeBody } from "@/lib/bodyParams";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { settingsFromRow } from "@/lib/pricing";
import { starterAssetLites, STARTER_TATTOOS } from "@/lib/starterTattoos";
import { LANDING_BODY, LANDING_TATTOOS } from "@/lib/landingTattoos";
import EditorClient from "@/components/editor/EditorClient";
import type { TattooData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ vitrine?: string | string[] }>;
}) {
  const { studio, user } = await requireStudio();
  const { id } = await params;
  const query = await searchParams;
  const studioId = studio.id;
  // A vitrine da página inicial abre a mesma boneca (corpo + artes) no editor da conta demo.
  const vitrine = (Array.isArray(query.vitrine) ? query.vitrine[0] : query.vitrine) === "1" && isDemoEmail(user.email);

  const project = await prisma.project.findFirst({
    where: { id, studioId },
    include: {
      client: true,
      tattoos: { orderBy: { sortOrder: "asc" } },
      quotes: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!project) notFound();

  const [clients, assets] = await Promise.all([
    prisma.client.findMany({
      where: { studioId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, whatsapp: true },
    }),
    prisma.tattooAsset.findMany({
      where: { studioId },
      orderBy: [{ favorite: "desc" }, { createdAt: "desc" }],
      select: { id: true, name: true, category: true, favorite: true, mime: true, width: true, height: true },
    }),
  ]);

  const settings = settingsFromRow(studio.priceSettings);
  const latest = project.quotes[0] ?? null;
  const baseUrl = appBaseUrl();
  const defaultValidUntil = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const tattoos: TattooData[] = vitrine
    ? LANDING_TATTOOS.map((t, i) => {
        const starter = STARTER_TATTOOS.find((s) => `/tattoos/${s.file}` === t.assetUrl);
        return {
          id: t.id,
          assetId: starter ? `starter:${starter.slug}` : t.id,
          assetName: t.name,
          assetUrl: t.assetUrl,
          sortOrder: i,
          faceIndex: t.faceIndex,
          baryU: t.baryU,
          baryV: t.baryV,
          baryW: t.baryW,
          widthCm: t.widthCm,
          heightCm: t.heightCm,
          rotation: t.rotation,
          tilt: t.tilt,
          opacity: t.opacity,
          visible: t.visible,
        };
      })
    : project.tattoos.map((t) => ({
        id: t.id,
        assetId: t.assetId,
        assetName: t.assetName,
        assetUrl: `/api/assets/${t.assetId}/file`,
        sortOrder: t.sortOrder,
        faceIndex: t.faceIndex,
        baryU: t.baryU,
        baryV: t.baryV,
        baryW: t.baryW,
        widthCm: t.widthCm,
        heightCm: t.heightCm,
        rotation: t.rotation,
        tilt: t.tilt,
        opacity: t.opacity,
        visible: t.visible,
      }));

  return (
    <EditorClient
      project={{
        id: project.id,
        name: project.name,
        clientId: project.clientId,
        clientName: project.client?.name ?? null,
        body: vitrine
          ? normalizeBody(LANDING_BODY)
          : normalizeBody({
              gender: project.bodyGender as "male" | "female",
              preset: project.bodyPreset as "magro" | "atletico" | "plus" | "custom",
              mass: project.bodyMass,
              muscle: project.bodyMuscle,
              heightCm: project.heightCm,
              skinTone: project.skinTone,
            }),
        tattoos,
      }}
      clients={clients}
      assets={assets}
      starterAssets={starterAssetLites()}
      settings={settings}
      studioName={studio.name}
      studioWhatsapp={studio.whatsapp}
      readOnly={isDemoEmail(user.email)}
      mannequin={vitrine}
      baseUrl={baseUrl}
      defaultValidUntil={defaultValidUntil}
      latestQuote={
        latest
          ? {
              id: latest.id,
              status: latest.status,
              token: latest.token,
              url: `${baseUrl}/q/${latest.token}`,
              region: latest.region,
              dimensions: latest.dimensions,
              style: latest.style,
              complexity: latest.complexity,
              hours: latest.hours,
              sessions: latest.sessions,
              notes: latest.notes,
              validUntil: latest.validUntil,
              computedPrice: latest.computedPrice,
              finalPrice: latest.finalPrice,
              changeMessage: latest.changeMessage ?? "",
            }
          : null
      }
    />
  );
}
