import type { Metadata } from "next";
import Link from "next/link";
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
        <p className="mt-3 text-xs text-muted">Última atualização: 28/12/2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-2xl text-cream">1. Objeto</h2>
            <p className="mt-2">
              O InkFlow é uma plataforma de visualização e planejamento de tatuagens: simulação do
              desenho em corpo 3D, experiência de realidade aumentada pelo celular, gestão de projetos
              e propostas compartilhadas com o cliente. A plataforma não realiza tatuagens, não emite
              laudo médico e não substitui o julgamento técnico do tatuador. A simulação é ilustrativa:
              pele, cicatrização, tinta e proporções reais podem variar.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">2. Acesso e conta</h2>
            <p className="mt-2">
              O acesso é liberado manualmente pelo administrador do InkFlow. Ao solicitar acesso, você
              concorda em fornecer dados verdadeiros, manter a confidencialidade da sua senha e
              responder pelas ações feitas na sua conta. O acesso pode ser suspenso ou encerrado em
              caso de uso indevido, fraude, inadimplência ou violação destes termos. Você deve ser
              maior de 18 anos para contratar um plano.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">3. Uso aceitável</h2>
            <p className="mt-2">
              Você é responsável pelos desenhos, textos, preços e demais conteúdos que envia, e declara
              ter autorização ou direitos para usá-los. Não é permitido usar a plataforma para conteúdo
              ilegal, ofensivo ou que viole direitos de terceiros, nem tentar acessar dados de outros
              estúdios ou burlar limites de plano. Os dados de cada estúdio são isolados dos demais.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">4. Propostas e links públicos</h2>
            <p className="mt-2">
              Ao gerar um link de proposta, o estúdio compartilha uma cópia da simulação e do
              orçamento com o cliente. Quem possuir o link pode visualizar a proposta; por isso, trate o
              link como confidencial. O estúdio pode revogar o link e gerar uma nova versão a qualquer
              momento. A aprovação no link registra a decisão do cliente para o estúdio, sem constituir
              cobrança automática entre cliente e InkFlow.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">5. Planos, pagamento e renovação</h2>
            <p className="mt-2">
              Cada conta usa o plano atribuído pelo administrador, com limites de projetos, desenhos e
              usuários aplicados no servidor. Os preços vigentes estão publicados em{" "}
              <Link href="/precos" className="text-copper hover:underline">
                /precos
              </Link>
              . A cobrança é combinada diretamente com o estúdio nesta etapa: não há débito automático
              pelo site. Salvo acordo diferente por escrito, o plano é mensal, renovado automaticamente
              a cada mês enquanto o pagamento estiver em dia, e pode ser alterado ou cancelado pelo
              administrador. O atraso superior a 7 dias pode levar à suspensão do acesso, sem devolução
              de valores já pagos.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">6. Reembolso e cancelamento</h2>
            <p className="mt-2">
              O cancelamento pode ser pedido a qualquer momento pelo e-mail de contato e vale para as
              próximas renovações; o período já pago segue disponível até o fim do ciclo. A
              implantação, quando contratada, não é reembolsável após a configuração inicial. Pedidos
              de reembolso de mensalidade são analisados em até 7 dias corridos e, quando devidos, são
              feitos pelo mesmo meio de pagamento em até 10 dias úteis. Nada aqui afasta o direito de
              arrependimento de 7 dias previsto no art. 49 do Código de Defesa do Consumidor para
              contratações feitas fora do estabelecimento comercial.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">7. Disponibilidade</h2>
            <p className="mt-2">
              Empenhamos esforço razoável para manter a plataforma disponível, com meta de
              disponibilidade mensal de 99% fora de manutenções programadas e de eventos de força
              maior. Não há garantia de operação livre de erros. Falhas de internet, navegador, celular
              ou de provedores externos (hospedagem, banco de dados, e-mail) podem afetar o acesso.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">8. Propriedade intelectual</h2>
            <p className="mt-2">
              O código, a marca, o layout e os textos do InkFlow pertencem ao InkFlow. Os desenhos,
              fotos e textos enviados pelo estúdio continuam do estúdio, que nos concede apenas a
              licença necessária para armazenar, processar e exibir esse conteúdo dentro da plataforma
              e nas propostas geradas por ele. Os modelos 3D, texturas e ambientes usados na simulação
              são de domínio público (CC0) ou licenciados para uso na plataforma.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">9. Limitação de responsabilidade</h2>
            <p className="mt-2">
              O InkFlow não responde por danos decorrentes da decisão do cliente de tatuar-se, da
              execução da tatuagem pelo estúdio nem por prejuízos indiretos, lucros cessantes ou perda
              de dados causados por fatores fora do nosso controle. Nossa responsabilidade total,
              quando cabível, fica limitada ao valor pago pela assinatura nos 3 meses anteriores ao
              evento. Nada aqui exclui direitos do consumidor que a lei não permita excluir.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">10. Encerramento e exclusão</h2>
            <p className="mt-2">
              Você pode pedir o encerramento da conta e a exclusão dos dados ao administrador. A
              exclusão remove os projetos, desenhos, clientes e propostas vinculados ao estúdio,
              conforme a Política de Privacidade.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">11. Alterações</h2>
            <p className="mt-2">
              Estes termos podem ser atualizados para refletir mudanças no produto ou na lei. Quando a
              mudança for relevante, avisaremos por e-mail ou no próprio painel com antecedência
              razoável. O uso da plataforma depois da entrada em vigor vale como aceite da nova versão.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">12. Legislação e foro</h2>
            <p className="mt-2">
              Estes termos são regidos pelas leis do Brasil. Fica eleito o foro da comarca do domicílio
              do contratante pessoa física para dirimir conflitos, sem prejuízo do foro escolhido pelo
              consumidor. Antes de qualquer medida judicial, as partes se comprometem a tentar solução
              direta pelo canal de contato.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">13. Contato</h2>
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
