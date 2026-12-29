import type { Metadata } from "next";
import { appBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { DEMO_VALID_UNTIL, isDemoQuoteToken } from "@/lib/demo";
import { normalizeBody } from "@/lib/bodyParams";
import { LANDING_BODY, LANDING_TATTOOS } from "@/lib/landingTattoos";
import type { QuoteSnapshot } from "@/lib/types";
import ClientProposal from "@/components/public/ClientProposal";

export const dynamic = "force-dynamic";

function parseSnapshot(json: string | null): QuoteSnapshot | null {
  if (!json) return null;
  try {
    const s = JSON.parse(json) as QuoteSnapshot;
    if (!s || s.version !== 1 || !s.body) return null;
    return s;
  } catch {
    return null;
  }
}

/** Prévia no WhatsApp e em redes: título, estúdio e imagem da arte. */
export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const quote = await prisma.quote.findUnique({ where: { token } });
  const snapshot = parseSnapshot(quote?.snapshotJson ?? null);
  if (!snapshot) {
    return { title: "Proposta de tatuagem — INKFLOW", robots: { index: false, follow: false } };
  }
  const base = appBaseUrl();
  const studioName = snapshot.studio.name || "Estúdio";
  const title = `${snapshot.projectName} — proposta de ${studioName}`;
  const description = `Simulação em 3D feita no estúdio ${studioName}. Gire o corpo, veja as medidas e aprove a proposta.`;
  const image = `${base}/api/public/${encodeURIComponent(token)}/image`;
  return {
    metadataBase: new URL(base),
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      siteName: studioName,
      type: "website",
      url: `${base}/q/${encodeURIComponent(token)}`,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

function Unavailable({ reason }: { reason: "missing" | "revoked" }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md text-center">
        <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.3em] text-cream">
          <span className="inline-block h-2 w-2 rounded-full bg-copper" />
          INKFLOW
        </span>
        <h1 className="mt-8 font-display text-4xl leading-tight text-cream">
          {reason === "revoked" ? "Este link foi encerrado." : "Este link não está disponível."}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {reason === "revoked"
            ? "O tatuador revogou esta proposta ou gerou uma versão mais recente. Peça o novo link no WhatsApp."
            : "Confira se copiou o endereço completo ou peça um novo link ao seu tatuador."}
        </p>
      </div>
    </main>
  );
}

export default async function PublicQuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const demo = isDemoQuoteToken(token);
  const quote = await prisma.quote.findUnique({ where: { token } });
  if (!quote) return <Unavailable reason="missing" />;
  if (!demo && quote.status === "REVOKED") return <Unavailable reason="revoked" />;

  const snapshot = parseSnapshot(quote.snapshotJson);
  if (!snapshot) return <Unavailable reason="missing" />;

  // O link de demonstração não pode ser revogado e tem validade distante.
  if (demo) snapshot.quote.validUntil = DEMO_VALID_UNTIL;

  // Enxuga o snapshot antes de enviar ao navegador: só o primeiro nome do cliente,
  // sem taxa horária interna nem IDs de arquivos do estúdio.
  const { hourlyRate: _hourlyRate, ...safeQuote } = snapshot.quote;
  const safeSnapshot: QuoteSnapshot = {
    ...snapshot,
    client: { name: snapshot.client.name.trim().split(/\s+/)[0] || "Cliente" },
    quote: safeQuote,
    tattoos: snapshot.tattoos.map(({ assetId: _assetId, ...t }) => t),
  };

  // A proposta de demonstração mostra a mesma boneca da abertura do site, com as 14 artes.
  if (demo) {
    safeSnapshot.body = normalizeBody(LANDING_BODY);
    safeSnapshot.tattoos = LANDING_TATTOOS.map((t, i) => ({
      id: t.id,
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
    }));
  }
  const showcaseIds = demo ? LANDING_TATTOOS.filter((t) => t.featured).map((t) => t.id) : null;

  return (
    <ClientProposal
      snapshot={safeSnapshot}
      token={token}
      initialStatus={demo ? "SENT" : quote.status}
      initialMessage={demo ? "" : (quote.changeMessage ?? "")}
      demo={demo}
      showcaseIds={showcaseIds}
    />
  );
}
