import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { planFor } from "@/lib/plans";
import { settingsFromRow } from "@/lib/pricing";
import SettingsForm from "@/components/SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { studio, membership, user } = await requireStudio();
  const plan = planFor(studio.plan);
  const demo = isDemoEmail(user.email);
  const [projectsCount, assetsCount, membersCount] = await Promise.all([
    prisma.project.count({ where: { studioId: studio.id, isArchived: false } }),
    prisma.tattooAsset.count({ where: { studioId: studio.id } }),
    prisma.studioMember.count({ where: { studioId: studio.id } }),
  ]);
  const settings = settingsFromRow(studio.priceSettings);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Configurações</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Seu estúdio e seus preços</h1>
        <p className="mt-2 text-sm text-muted">
          O cálculo do orçamento usa estes valores. O valor final continua editável em cada proposta.
        </p>
      </div>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="card p-5">
          <p className="label">Plano atual</p>
          <p className="font-display text-2xl text-cream">{demo ? "Demonstração" : plan.label}</p>
          {!demo && <p className="mt-1 text-xs text-copper">{plan.priceLabel}</p>}
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {demo
              ? "Conta de demonstração: os dados são de exemplo e não são salvos. Crie seu próprio estúdio para usar com seus clientes."
              : plan.description}
          </p>
        </div>
        <div className="card p-5">
          <p className="label">Uso do plano</p>
          <dl className="mt-2 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Projetos ativos</dt>
              <dd className="tabular-nums text-cream">
                {projectsCount}/{plan.activeProjects}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Desenhos</dt>
              <dd className="tabular-nums text-cream">
                {assetsCount}/{plan.assets}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Usuários</dt>
              <dd className="tabular-nums text-cream">
                {membersCount}/{plan.users}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">Limites aplicados no servidor.</p>
        </div>
        <div className="card p-5">
          <p className="label">Sua conta</p>
          <p className="truncate text-sm text-cream">{membership.role === "owner" ? "Proprietário" : "Membro"}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Cada estúdio tem os próprios dados: projetos, desenhos, clientes e propostas só podem ser
            acessados por membros do estúdio.
          </p>
        </div>
      </section>

      <SettingsForm
        studioName={studio.name}
        whatsapp={studio.whatsapp}
        settings={settings}
        readOnly={demo}
      />
    </div>
  );
}
