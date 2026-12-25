import Link from "next/link";
import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { brl, dateTime } from "@/lib/format";
import { StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function QuotesPage() {
  const { studio } = await requireStudio();
  const quotes = await prisma.quote.findMany({
    where: { studioId: studio.id },
    orderBy: { createdAt: "desc" },
    include: { project: { select: { id: true, name: true } }, client: true },
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Orçamentos</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Propostas enviadas</h1>
        <p className="mt-2 text-sm text-muted">
          O link enviado guarda uma cópia fixa da proposta. Editar o projeto não muda o que o cliente recebeu.
        </p>
      </div>

      {quotes.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="font-display text-xl text-cream">Nenhum orçamento gerado</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Abra um projeto, monte o orçamento e clique em “Salvar e gerar link do cliente”.
          </p>
          <Link href="/app/projects" className="btn-primary mt-5">
            Ir para projetos
          </Link>
        </div>
      ) : (
        <div className="card divide-y divide-line">
          {quotes.map((q) => (
            <Link
              key={q.id}
              href={`/app/quotes/${q.id}`}
              className="flex flex-col gap-3 px-4 py-4 transition hover:bg-panel2/50 sm:flex-row sm:items-center sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-cream">
                  {q.project.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {q.client?.name ?? "Cliente"} · {q.region || "Sem região"} · {q.style} · {q.hours}h ·{" "}
                  {q.sessions} {q.sessions === 1 ? "sessão" : "sessões"}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {q.sentAt ? `Enviado em ${dateTime(q.sentAt)}` : `Criado em ${dateTime(q.createdAt)}`}
                </p>
              </div>
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <StatusPill status={q.status} />
                <p className="min-w-24 text-right font-display text-xl text-cream tabular-nums">{brl(q.finalPrice)}</p>
                <span className="hidden text-copper sm:inline">→</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
