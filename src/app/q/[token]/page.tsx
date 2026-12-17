import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import type { QuoteSnapshot } from "@/lib/types";
import ClientProposal from "@/components/public/ClientProposal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Proposta de tatuagem — INKFLOW",
  robots: { index: false, follow: false },
};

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
  const quote = await prisma.quote.findUnique({ where: { token } });
  if (!quote) return <Unavailable reason="missing" />;
  if (quote.status === "REVOKED") return <Unavailable reason="revoked" />;
  if (!quote.snapshotJson) return <Unavailable reason="missing" />;

  let snapshot: QuoteSnapshot;
  try {
    snapshot = JSON.parse(quote.snapshotJson) as QuoteSnapshot;
  } catch {
    return <Unavailable reason="missing" />;
  }
  if (!snapshot || snapshot.version !== 1 || !snapshot.body) return <Unavailable reason="missing" />;

  return (
    <ClientProposal
      snapshot={snapshot}
      token={token}
      initialStatus={quote.status}
      initialMessage={quote.changeMessage ?? ""}
    />
  );
}
