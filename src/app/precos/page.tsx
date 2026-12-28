import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/SiteChrome";
import { PLAN_KEYS, planFor } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Planos e preços — INKFLOW",
  description:
    "Planos do InkFlow para tatuadores e estúdios: simulação 3D, biblioteca de desenhos, propostas com link privado e aprovação do cliente.",
  alternates: { canonical: "/precos" },
};

export default function PricingPage() {
  const plans = PLAN_KEYS.map((key) => ({ key, ...planFor(key) }));
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Planos</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight text-cream sm:text-5xl">
          Escolha o plano do seu estúdio.
        </h1>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted">
          Todos os planos incluem o simulador 3D, a biblioteca de desenhos, o orçamento editável e o link
          privado de proposta para o cliente aprovar. O acesso é liberado pelo administrador após a
          solicitação.
        </p>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const highlight = plan.key === "pro";
            return (
              <article
                key={plan.key}
                className={`flex flex-col rounded-2xl border p-6 ${
                  highlight ? "border-copper/60 bg-copper/[0.06]" : "border-line bg-panel"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-2xl text-cream">{plan.label}</h2>
                  {highlight && (
                    <span className="rounded-full border border-copper/40 bg-copper/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-copper">
                      Mais escolhido
                    </span>
                  )}
                </div>
                <p className="mt-3 font-display text-3xl text-copper">{plan.priceLabel}</p>
                <p className="mt-3 text-sm leading-relaxed text-muted">{plan.description}</p>
                <ul className="mt-5 space-y-2 text-sm text-muted">
                  <li>
                    <span className="text-cream tabular-nums">{plan.activeProjects.toLocaleString("pt-BR")}</span>{" "}
                    projetos ativos
                  </li>
                  <li>
                    <span className="text-cream tabular-nums">{plan.assets.toLocaleString("pt-BR")}</span> desenhos na
                    biblioteca
                  </li>
                  <li>
                    <span className="text-cream tabular-nums">{plan.users}</span>{" "}
                    {plan.users === 1 ? "usuário" : "usuários"}
                  </li>
                  <li>Propostas com link privado e aprovação do cliente</li>
                  <li>Exportação PNG em alta resolução</li>
                </ul>
                <div className="mt-6 flex-1" />
                <Link href="/solicitar-acesso" className={`${highlight ? "btn-primary" : "btn"} w-full`}>
                  Solicitar acesso
                </Link>
              </article>
            );
          })}
        </div>

        <div className="mt-10 rounded-2xl border border-line bg-panel2/50 p-5 text-xs leading-relaxed text-muted">
          A cobrança é combinada diretamente com o estúdio nesta etapa: após a aprovação do acesso, o
          administrador envia as instruções de pagamento e ativa o plano escolhido. Não há cobrança
          automática no cartão pelo site. Consulte os{" "}
          <Link href="/termos" className="text-copper hover:underline">
            Termos de utilização
          </Link>{" "}
          para regras de renovação, cancelamento e reembolso.
        </div>
      </section>
    </PublicPageShell>
  );
}
