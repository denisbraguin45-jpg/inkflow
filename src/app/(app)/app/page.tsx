import Link from "next/link";
import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { brl, dateShort, dateTime } from "@/lib/format";
import { StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { studio, user } = await requireStudio();
  const studioId = studio.id;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [projectsCount, quotes, recentProjects, recentQuotes, clientsCount, assetsCount] = await Promise.all([
    prisma.project.count({ where: { studioId, isArchived: false } }),
    prisma.quote.findMany({ where: { studioId }, select: { status: true, finalPrice: true, decidedAt: true } }),
    prisma.project.findMany({
      where: { studioId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { client: true, tattoos: { select: { id: true } }, quotes: { orderBy: { createdAt: "desc" }, take: 1 } },
    }),
    prisma.quote.findMany({
      where: { studioId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { project: { select: { name: true } }, client: { select: { name: true } } },
    }),
    prisma.client.count({ where: { studioId } }),
    prisma.tattooAsset.count({ where: { studioId } }),
  ]);

  const sent = quotes.filter((q) => q.status === "SENT").length;
  const approved = quotes.filter((q) => q.status === "APPROVED");
  const changeRequested = quotes.filter((q) => q.status === "CHANGE_REQUESTED").length;
  const revenue = approved
    .filter((q) => q.decidedAt && q.decidedAt >= monthStart)
    .reduce((sum, q) => sum + q.finalPrice, 0);

  const cards = [
    { label: "Projetos ativos", value: String(projectsCount), sub: `${clientsCount} clientes · ${assetsCount} desenhos` },
    { label: "Orçamentos enviados", value: String(sent), sub: "aguardando o cliente abrir o link" },
    { label: "Aprovados", value: String(approved.length), sub: "fechados pelo link" },
    { label: "Alterações solicitadas", value: String(changeRequested), sub: "pedidos para revisar" },
    { label: "Faturamento estimado", value: brl(revenue), sub: "aprovados neste mês" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Painel</p>
          <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Olá, {user.name || studio.name}</h1>
          <p className="mt-2 text-sm text-muted">
            O caminho mais curto entre o desenho e o orçamento aprovado.
          </p>
        </div>
        <Link href="/app/projects" className="btn-primary self-start sm:self-auto">
          Novo projeto
        </Link>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card min-w-0 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{c.label}</p>
            <p className="mt-2 break-words font-display text-xl text-cream tabular-nums sm:text-2xl xl:text-[1.6rem]">
              {c.value}
            </p>
            <p className="mt-1 text-xs text-muted">{c.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-cream">Projetos recentes</h2>
            <Link href="/app/projects" className="text-xs text-copper hover:underline">
              Ver todos
            </Link>
          </div>
          {recentProjects.length === 0 ? (
            <div className="card px-5 py-10 text-center text-sm text-muted">
              Nenhum projeto ainda. Crie o primeiro para ver o desenho no corpo.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentProjects.map((p) => {
                const q = p.quotes[0];
                const bodyLabel = `${p.bodyGender === "male" ? "Masculino" : "Feminino"} · ${Math.round(p.heightCm)} cm`;
                return (
                  <Link
                    key={p.id}
                    href={`/app/projects/${p.id}`}
                    className="card flex items-center gap-4 p-4 transition hover:border-copper/40"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-panel2 font-display text-lg text-copper">
                      {p.tattoos.length}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-cream">{p.name}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {p.client?.name ?? "Sem cliente"} · {bodyLabel} · {p.tattoos.length}{" "}
                        {p.tattoos.length === 1 ? "tatuagem" : "tatuagens"}
                      </p>
                    </div>
                    <div className="hidden shrink-0 text-right sm:block">
                      {q ? <StatusPill status={q.status} /> : <span className="pill border-line text-muted">Sem orçamento</span>}
                      <p className="mt-1.5 text-[11px] text-muted">{dateShort(p.updatedAt)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl text-cream">Orçamentos recentes</h2>
            <Link href="/app/quotes" className="text-xs text-copper hover:underline">
              Ver todos
            </Link>
          </div>
          {recentQuotes.length === 0 ? (
            <div className="card px-5 py-10 text-center text-sm text-muted">
              Gere um link no editor do projeto para acompanhar a resposta do cliente aqui.
            </div>
          ) : (
            <div className="card divide-y divide-line">
              {recentQuotes.map((q) => (
                <Link key={q.id} href={`/app/quotes/${q.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-panel2/50">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-cream">
                      {q.client?.name ?? "Cliente"} <span className="text-muted">· {q.project.name}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {dateTime(q.sentAt ?? q.createdAt)} · {q.region || "Sem região"}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-cream tabular-nums">{brl(q.finalPrice)}</p>
                    <div className="mt-1">
                      <StatusPill status={q.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
