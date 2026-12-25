import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudio } from "@/lib/auth";
import { appBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { brl, dateBr, dateTime } from "@/lib/format";
import { COMPLEXITY_LABELS } from "@/lib/pricing";
import { StatusPill } from "@/components/ui";
import QuoteActions from "@/components/QuoteActions";

export const dynamic = "force-dynamic";

export default async function QuoteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { studio, user } = await requireStudio();
  const { id } = await params;
  const quote = await prisma.quote.findFirst({
    where: { id, studioId: studio.id },
    include: { project: true, client: true },
  });
  if (!quote) notFound();

  const baseUrl = appBaseUrl();
  const shareUrl = `${baseUrl}/q/${quote.token}`;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/app/quotes" className="text-xs text-muted transition hover:text-cream">
          ← Orçamentos
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl text-cream sm:text-4xl">{quote.project.name}</h1>
          <StatusPill status={quote.status} />
        </div>
        <p className="mt-2 text-sm text-muted">
          Cliente: {quote.client?.name ?? "Cliente"} · Proposta #{quote.id.slice(-6).toUpperCase()}
        </p>
      </div>

      {quote.status === "CHANGE_REQUESTED" && quote.changeMessage && (
        <div className="card border-amber-500/30 bg-amber-500/10 p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">Alteração solicitada pelo cliente</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-cream">{quote.changeMessage}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="card p-5 sm:p-6">
          <h2 className="font-display text-xl text-cream">Resumo da proposta</h2>
          <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <Row label="Região" value={quote.region || "—"} />
            <Row label="Dimensões" value={quote.dimensions || "—"} />
            <Row label="Estilo" value={quote.style} />
            <Row label="Complexidade" value={COMPLEXITY_LABELS[quote.complexity] ?? quote.complexity} />
            <Row label="Tempo estimado" value={`${quote.hours} h`} />
            <Row label="Sessões" value={String(quote.sessions)} />
            <Row label="Validade" value={dateBr(quote.validUntil)} />
            <Row label="Enviado em" value={dateTime(quote.sentAt)} />
          </dl>

          <div className="mt-6 rounded-xl border border-line bg-panel2/50 p-4">
            <p className="label">Cálculo</p>
            <div className="space-y-1.5 text-sm text-muted">
              <div className="flex justify-between">
                <span>
                  {quote.hours} h × {brl(quote.hourlyRate)}
                </span>
                <span className="tabular-nums text-cream">{brl(quote.hours * quote.hourlyRate)}</span>
              </div>
              <div className="flex justify-between">
                <span>Complexidade × {quote.complexityFactor}</span>
                <span className="tabular-nums">—</span>
              </div>
              <div className="flex justify-between">
                <span>Estilo × {quote.styleFactor}</span>
                <span className="tabular-nums">—</span>
              </div>
              <div className="flex justify-between">
                <span>Região × {quote.regionFactor}</span>
                <span className="tabular-nums">—</span>
              </div>
              <div className="flex justify-between">
                <span>Valor calculado</span>
                <span className="tabular-nums text-cream">{brl(quote.computedPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span>Valor mínimo do estúdio</span>
                <span className="tabular-nums">{brl(quote.minPrice)}</span>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between border-t border-line pt-3">
              <span className="text-sm text-muted">Valor final</span>
              <span className="font-display text-3xl text-copper tabular-nums">{brl(quote.finalPrice)}</span>
            </div>
          </div>

          {quote.notes && (
            <div className="mt-5">
              <p className="label">Observações</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{quote.notes}</p>
            </div>
          )}
        </section>

        <div className="space-y-4">
          <QuoteActions
            quoteId={quote.id}
            initialUrl={shareUrl}
            status={quote.status}
            clientName={quote.client?.name ?? "Cliente"}
            clientWhatsapp={quote.client?.whatsapp ?? ""}
            studioName={studio.name}
            projectName={quote.project.name}
            readOnly={isDemoEmail(user.email)}
          />

          <div className="card p-5 text-xs leading-relaxed text-muted">
            <p className="mb-1 font-semibold uppercase tracking-[0.14em] text-cream">Cópia fixa</p>
            O link guarda uma cópia do corpo, das posições das tatuagens, das imagens, dos preços e dos textos do
            momento em que foi gerado. Se você editar o projeto depois, use “Regenerar link” para criar uma nova
            versão.
          </div>

          <Link href={`/app/projects/${quote.projectId}`} className="btn w-full">
            Abrir projeto no editor
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-0.5 text-cream">{value}</dd>
    </div>
  );
}
