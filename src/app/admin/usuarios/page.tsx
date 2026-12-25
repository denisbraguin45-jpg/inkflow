import { getSessionUser } from "@/lib/auth";
import { statusLabel } from "@/lib/admin";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { dateShort, dateTime } from "@/lib/format";
import { planFor } from "@/lib/plans";
import UserActions from "@/components/admin/UserActions";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await getSessionUser();
  const [users, plans] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        memberships: { include: { studio: true }, orderBy: { createdAt: "asc" } },
      },
    }),
    prisma.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const planOptions = plans.map((p) => ({ id: p.id, name: p.name }));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Usuários</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Controle de acesso</h1>
        <p className="mt-2 text-sm text-muted">
          Aprove, rejeite, suspenda, reative, altere o plano ou exclua contas. As mudanças valem na
          hora em todas as rotas privadas.
        </p>
      </div>

      <div className="space-y-3">
        {users.map((u) => {
          const st = statusLabel(u.accessStatus);
          const studio = u.memberships[0]?.studio;
          const plan = studio ? planFor(studio.plan) : null;
          return (
            <article key={u.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl text-cream">{u.name || "Sem nome"}</h2>
                    <span className={`pill ${st.tone}`}>{st.label}</span>
                    {u.role === "super_admin" && (
                      <span className="pill border-copper/30 bg-copper/10 text-copper">super_admin</span>
                    )}
                    {isDemoEmail(u.email) && <span className="pill border-line text-muted">demo</span>}
                  </div>
                  <p className="mt-1 break-all text-sm text-muted">
                    <a href={`mailto:${u.email}`} className="text-copper hover:underline">
                      {u.email}
                    </a>
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-muted sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="inline text-muted/70">Estúdio: </dt>
                      <dd className="inline text-cream">{studio?.name ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline text-muted/70">Plano: </dt>
                      <dd className="inline text-cream">{plan ? plan.label : "—"}</dd>
                    </div>
                    <div>
                      <dt className="inline text-muted/70">Cadastro: </dt>
                      <dd className="inline text-cream">{dateShort(u.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="inline text-muted/70">Último acesso: </dt>
                      <dd className="inline text-cream">{u.lastLoginAt ? dateTime(u.lastLoginAt) : "Nunca"}</dd>
                    </div>
                  </dl>
                </div>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                <UserActions
                  id={u.id}
                  email={u.email}
                  status={u.accessStatus}
                  plan={studio?.plan ?? ""}
                  planOptions={planOptions}
                  hasPassword={Boolean(u.passwordHash)}
                  isSelf={admin?.id === u.id}
                  isSuper={u.role === "super_admin"}
                  isDemo={isDemoEmail(u.email)}
                />
              </div>
            </article>
          );
        })}
        {users.length === 0 && (
          <div className="card px-5 py-12 text-center text-sm text-muted">Nenhum usuário cadastrado.</div>
        )}
      </div>
    </div>
  );
}
