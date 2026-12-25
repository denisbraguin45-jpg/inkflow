import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public/SiteChrome";

export const metadata: Metadata = {
  title: "Termos de utilização — INKFLOW",
  description: "Termos de utilização do InkFlow.",
};

export default function TermsPage() {
  return (
    <PublicPageShell>
      <article className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Legal</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">Termos de utilização</h1>
        <p className="mt-3 text-xs text-muted">Última atualização: 24/12/2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-2xl text-cream">1. Objeto</h2>
            <p className="mt-2">
              O InkFlow é uma plataforma de visualização e planejamento de tatuagens: simulação do
              desenho em corpo 3D, experiência de realidade aumentada pelo celular, gestão de
              projetos e propostas compartilhadas com o cliente. A plataforma não realiza tatuagens
              nem substitui o julgamento técnico do tatuador.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">2. Acesso e conta</h2>
            <p className="mt-2">
              O acesso é liberado manualmente pelo administrador do InkFlow. Ao solicitar acesso, você
              concorda em fornecer dados verdadeiros e manter a confidencialidade da sua senha. O
              acesso pode ser suspenso ou encerrado em caso de uso indevido, fraude ou violação
              destes termos.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">3. Uso aceitável</h2>
            <p className="mt-2">
              Você é responsável pelos desenhos, textos, preços e demais conteúdos que envia. Não é
              permitido usar a plataforma para conteúdo ilegal, ofensivo ou que viole direitos de
              terceiros. Os dados de cada estúdio são isolados dos demais.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">4. Propostas e links públicos</h2>
            <p className="mt-2">
              Ao gerar um link de proposta, o estúdio compartilha uma cópia da simulação e do
              orçamento com o cliente. O estúdio pode revogar o link e gerar uma nova versão a
              qualquer momento. A aprovação no link registra a decisão do cliente para o estúdio,
              sem constituir cobrança automática.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">5. Planos e limites</h2>
            <p className="mt-2">
              Cada conta usa o plano atribuído pelo administrador, com limites de projetos, desenhos
              e usuários aplicados no servidor. A cobrança, quando contratada, é combinada
              diretamente com o estúdio nesta etapa.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">6. Encerramento e exclusão</h2>
            <p className="mt-2">
              Você pode pedir o encerramento da conta e a exclusão dos dados ao administrador. A
              exclusão remove os projetos, desenhos, clientes e propostas vinculados ao estúdio,
              conforme a Política de Privacidade.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">7. Contato</h2>
            <p className="mt-2">
              Dúvidas sobre estes termos podem ser enviadas para{" "}
              <a href="mailto:contato@inkflow.app" className="text-copper hover:underline">
                contato@inkflow.app
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </PublicPageShell>
  );
}
