import { statusLabel } from "@/lib/admin";
import { prisma } from "@/lib/db";
import { dateTime } from "@/lib/format";
import RequestActions from "@/components/admin/RequestActions";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  const requests = await prisma.accessRequest.findMany({ orderBy: { createdAt: "desc" } });
  const sorted = [...requests].sort((a, b) => {
    const rank = (s: string) => (s === "pending" ? 0 : s === "approved" ? 1 : 2);
    return rank(a.status) - rank(b.status) || b.createdAt.getTime() - a.createdAt.getTime();
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Solicitações</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Pedidos de acesso</h1>
        <p className="mt-2 text-sm text-muted">
          Ao aprovar, o usuário e o estúdio são criados e um link de ativação de uso único é gerado.
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="card px-5 py-12 text-center text-sm text-muted">Nenhuma solicitação recebida ainda.</div>
      ) : (
        <div className="space-y-3">
          {sorted.map((r) => {
            const st = statusLabel(r.status);
            return (
              <article key={r.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl text-cream">{r.fullName}</h2>
                    <p className="mt-0.5 text-sm text-muted">
                      {r.studioName} · <a href={`mailto:${r.email}`} className="text-copper hover:underline">{r.email}</a>
                      {r.phone ? ` · ${r.phone}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Recebida em {dateTime(r.createdAt)}
                      {r.reviewedAt ? ` · analisada em ${dateTime(r.reviewedAt)}` : ""}
                    </p>
                  </div>
                  <span className={`pill ${st.tone}`}>{st.label}</span>
                </div>
                <div className="mt-4">
                  <RequestActions id={r.id} status={r.status} notes={r.notes} email={r.email} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
