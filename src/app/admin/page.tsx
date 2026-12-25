import Link from "next/link";
import { statusLabel } from "@/lib/admin";
import { prisma } from "@/lib/db";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const ACTION_LABELS: Record<string, string> = {
  "request.approve": "Aprovou solicitação",
  "request.reject": "Rejeitou solicitação",
  "request.note": "Atualizou observação interna",
  "user.approve": "Aprovou usuário",
  "user.reactivate": "Reativou usuário",
  "user.reject": "Rejeitou usuário",
  "user.suspend": "Suspendeu usuário",
  "user.plan": "Alterou plano",
  "user.newlink": "Gerou novo link de acesso",
  "user.delete": "Excluiu conta",
  "invite.create": "Criou convite",
  "invite.revoke": "Revogou convite",
};

export default async function AdminDashboardPage() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [
    totalUsers,
    approvedUsers,
    pendingUsers,
    suspendedUsers,
    totalStudios,
    newSignups,
    pendingRequests,
    logs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { accessStatus: "approved" } }),
    prisma.user.count({ where: { accessStatus: "pending" } }),
    prisma.user.count({ where: { accessStatus: "suspended" } }),
    prisma.studio.count(),
    prisma.user.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
    prisma.accessRequest.count({ where: { status: "pending" } }),
    prisma.adminLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { admin: { select: { email: true } } } }),
  ]);

  const cards = [
    { label: "Usuários cadastrados", value: totalUsers, sub: "contas na plataforma" },
    { label: "Usuários aprovados", value: approvedUsers, sub: "com acesso liberado", tone: "text-emerald-300" },
    { label: "Solicitações pendentes", value: pendingRequests, sub: "aguardando análise", tone: "text-amber-300" },
    { label: "Usuários suspensos", value: suspendedUsers, sub: "acesso bloqueado", tone: "text-orange-300" },
    { label: "Total de estúdios", value: totalStudios, sub: "organizações criadas" },
    { label: "Novos cadastros", value: newSignups, sub: "últimos 30 dias" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Administração</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Visão geral da plataforma</h1>
        <p className="mt-2 text-sm text-muted">
          Controle quem pode usar o InkFlow: aprove, rejeite, suspenda e acompanhe cada ação.
        </p>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="card min-w-0 p-4 sm:p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{c.label}</p>
            <p className={`mt-2 font-display text-3xl tabular-nums ${c.tone ?? "text-cream"}`}>{c.value}</p>
            <p className="mt-1 text-xs text-muted">{c.sub}</p>
          </div>
        ))}
      </section>

      {pendingRequests > 0 && (
        <div className="card flex flex-col gap-3 border-amber-500/30 bg-amber-500/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-cream">
              {pendingRequests} {pendingRequests === 1 ? "solicitação aguarda" : "solicitações aguardam"} análise
            </p>
            <p className="mt-1 text-sm text-muted">Aprove para gerar o link de ativação do estúdio.</p>
          </div>
          <Link href="/admin/solicitacoes" className="btn-primary shrink-0">
            Ver solicitações
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link href="/admin/solicitacoes" className="card p-5 transition hover:border-copper/40">
          <p className="font-display text-xl text-cream">Solicitações</p>
          <p className="mt-1 text-sm text-muted">Aprovar, rejeitar e registrar observações internas.</p>
        </Link>
        <Link href="/admin/usuarios" className="card p-5 transition hover:border-copper/40">
          <p className="font-display text-xl text-cream">Usuários</p>
          <p className="mt-1 text-sm text-muted">Estados de acesso, plano, link de acesso e exclusão.</p>
        </Link>
        <Link href="/admin/convites" className="card p-5 transition hover:border-copper/40">
          <p className="font-display text-xl text-cream">Convites</p>
          <p className="mt-1 text-sm text-muted">Convide um e-mail diretamente com link de uso único.</p>
        </Link>
      </div>

      <section>
        <h2 className="font-display text-xl text-cream">Ações administrativas recentes</h2>
        {logs.length === 0 ? (
          <div className="card mt-3 px-5 py-8 text-center text-sm text-muted">
            Nenhuma ação registrada ainda.
          </div>
        ) : (
          <div className="card mt-3 divide-y divide-line">
            {logs.map((log) => {
              const meta = (log.metadata ?? {}) as Record<string, unknown>;
              const target = typeof meta.email === "string" ? meta.email : null;
              return (
                <div key={log.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm text-cream">{ACTION_LABELS[log.action] ?? log.action}</p>
                    <p className="truncate text-xs text-muted">
                      por {log.admin.email}
                      {target ? ` · ${target}` : ""}
                      {typeof meta.plan === "string" ? ` · plano ${meta.plan}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{dateTime(log.createdAt)}</span>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-xs text-muted">
          Status possíveis: <span className={statusLabel("approved").tone}>aprovado</span>,{" "}
          <span className={statusLabel("pending").tone}>pendente</span>,{" "}
          <span className={statusLabel("rejected").tone}>rejeitado</span> e{" "}
          <span className={statusLabel("suspended").tone}>suspenso</span>.
        </p>
      </section>
    </div>
  );
}
