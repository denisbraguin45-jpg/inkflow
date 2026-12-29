import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/SiteChrome";

export const metadata: Metadata = {
  title: "Planos e preços — INKFLOW",
  description:
    "Tabela oficial de preços do InkFlow: mensal R$ 100, semestral R$ 450, anual R$ 600 e implementação R$ 200. A recorrência começa 1 mês após a contratação.",
  alternates: { canonical: "/precos" },
};

const MODALITIES = [
  {
    key: "mensal",
    label: "Mensal",
    price: "R$ 100,00",
    unit: "/mês",
    badge: "Sem fidelidade",
    detail: "Renovação a cada mês.",
    initial: "R$ 200,00",
    initialDetail: "R$ 200,00 de implementação + R$ 100,00 da primeira mensalidade − R$ 100,00 do mês grátis",
    highlight: false,
  },
  {
    key: "semestral",
    label: "Semestral",
    price: "R$ 450,00",
    unit: "",
    badge: "25% de desconto",
    detail: "6 meses · R$ 75,00/mês",
    initial: "R$ 550,00",
    initialDetail: "R$ 200,00 de implementação + R$ 450,00 do primeiro semestre − R$ 100,00 do mês grátis",
    highlight: false,
  },
  {
    key: "anual",
    label: "Anual",
    price: "R$ 600,00",
    unit: "",
    badge: "50% de desconto",
    detail: "12 meses · R$ 50,00/mês",
    initial: "R$ 700,00",
    initialDetail: "R$ 200,00 de implementação + R$ 600,00 do primeiro ano − R$ 100,00 do mês grátis",
    highlight: true,
  },
];

export default function PricingPage() {
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">
          Tabela oficial de preços
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl leading-tight text-cream sm:text-5xl">
          Um só plano, três formas de pagar.
        </h1>
        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-muted">
          Todos os planos incluem o simulador 3D, a biblioteca de desenhos, o orçamento editável e o
          link privado de proposta para o cliente aprovar. A implementação é paga uma única vez e dá
          1 mês grátis (R$ 100,00 de desconto). A recorrência é depois de 1 mês para todos os planos.
        </p>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {MODALITIES.map((m) => (
            <article
              key={m.key}
              className={`flex flex-col rounded-2xl border p-6 ${
                m.highlight ? "border-copper/60 bg-copper/[0.06]" : "border-line bg-panel"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-2xl text-cream">{m.label}</h2>
                <span className="shrink-0 rounded-full border border-copper/40 bg-copper/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-copper">
                  {m.badge}
                </span>
              </div>
              <p className="mt-4 font-display text-4xl text-copper tabular-nums">
                {m.price}
                {m.unit && <span className="text-xl text-muted">{m.unit}</span>}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{m.detail}</p>
              <div className="mt-5 border-t border-line pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Investimento inicial
                </p>
                <p className="mt-1 font-display text-2xl text-cream tabular-nums">{m.initial}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">{m.initialDetail}</p>
              </div>
              <div className="mt-6 flex-1" />
              <Link href="/solicitar-acesso" className={`${m.highlight ? "btn-primary" : "btn"} w-full`}>
                Solicitar acesso
              </Link>
            </article>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-copper/30 bg-copper/[0.05] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-display text-xl text-cream">Implementação</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Pagamento único: configuração do estúdio, catálogo de modelos prontos e treinamento de uso.
              Inclui 1 mês grátis (R$ 100,00 de desconto no investimento inicial).
            </p>
          </div>
          <p className="shrink-0 font-display text-3xl text-copper tabular-nums">R$ 200,00</p>
        </div>

        <div className="mt-6 rounded-2xl border border-line bg-panel2/50 p-5 text-xs leading-relaxed text-muted">
          O investimento inicial soma a implementação de R$ 200,00 e a primeira cobrança da modalidade
          escolhida, menos R$ 100,00 do mês grátis da implementação. A recorrência é depois de 1 mês
          para todos os planos. A cobrança é combinada
          diretamente com o estúdio nesta etapa: após a aprovação do acesso, o administrador envia as
          instruções de pagamento e ativa o plano escolhido. Não há cobrança automática no cartão pelo
          site. Consulte os{" "}
          <Link href="/termos" className="text-copper hover:underline">
            Termos de utilização
          </Link>{" "}
          para regras de renovação, cancelamento e reembolso.
        </div>
      </section>
    </PublicPageShell>
  );
}
