import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public/SiteChrome";

export const metadata: Metadata = {
  title: "Política de privacidade — INKFLOW",
  description: "Política de privacidade do InkFlow.",
};

export default function PrivacyPage() {
  return (
    <PublicPageShell>
      <article className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Legal</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">Política de privacidade</h1>
        <p className="mt-3 text-xs text-muted">Última atualização: 28/12/2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-2xl text-cream">1. Quem trata os dados</h2>
            <p className="mt-2">
              O InkFlow é o controlador dos dados usados para operar a plataforma, liberar acessos e
              prestar suporte. Em relação aos dados de clientes e às artes que o estúdio cadastra, o
              estúdio é o controlador e o InkFlow atua como operador, tratando esses dados apenas
              conforme as instruções do estúdio e para as finalidades do serviço.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">2. Dados que coletamos</h2>
            <p className="mt-2">
              Na solicitação de acesso e na ativação da conta: nome, e-mail, telefone e nome do
              estúdio. Durante o uso: projetos, desenhos, clientes, orçamentos, propostas e registros
              de acesso (data, último login e ações administrativas). A senha é guardada apenas como
              hash criptográfico. Fotos para a câmera são processadas no próprio aparelho e não são
              enviadas aos nossos servidores.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">3. Bases legais e finalidades</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-cream">Execução de contrato</strong> (art. 7º, V): criar a
                conta, autenticar, operar o simulador, salvar projetos e gerar propostas.
              </li>
              <li>
                <strong className="text-cream">Legítimo interesse</strong> (art. 7º, IX): analisar
                solicitações de acesso, prevenir fraude e abuso, registrar ações administrativas e
                manter a segurança da plataforma.
              </li>
              <li>
                <strong className="text-cream">Cumprimento de obrigação legal</strong> (art. 7º, II):
                guardar registros exigidos por lei, como logs de acesso.
              </li>
              <li>
                <strong className="text-cream">Consentimento</strong> (art. 7º, I): quando aplicável,
                como no envio de novidades por e-mail, que pode ser cancelado a qualquer momento.
              </li>
            </ul>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">4. Compartilhamento e transferência internacional</h2>
            <p className="mt-2">
              Os dados ficam hospedados em provedores de infraestrutura e banco de dados (Neon e
              Vercel), que podem manter servidores fora do Brasil, e podem ser enviados por provedor de
              e-mail transacional para entregar links de acesso. Nesses casos, a transferência segue as
              cláusulas contratuais e medidas de segurança dos provedores. Não vendemos dados pessoais
              nem usamos rastreamento de terceiros.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">5. Cookies</h2>
            <p className="mt-2">
              Usamos apenas um cookie essencial de sessão (httpOnly) para manter você conectado. Não
              há cookies de publicidade nem rastreamento de terceiros.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">6. Por quanto tempo guardamos</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>Dados da conta e do estúdio: enquanto a conta estiver ativa e por até 30 dias após a exclusão, para recuperação de engano.</li>
              <li>Projetos, desenhos, clientes e propostas: apagados junto com a conta ou a pedido do estúdio.</li>
              <li>Registros administrativos (logs): até 24 meses, sem dados sensíveis.</li>
              <li>Solicitações de acesso não aprovadas: até 12 meses.</li>
              <li>Registros de acesso exigidos por lei: pelo prazo legal aplicável (Marco Civil da Internet, art. 15).</li>
            </ul>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">7. Seus direitos</h2>
            <p className="mt-2">
              Conforme a LGPD, você pode pedir confirmação de tratamento, acesso, correção, anonimização,
              portabilidade, eliminação e informações sobre compartilhamento, além de revogar
              consentimento. Respondemos em até 15 dias. Para exercer seus direitos, fale com o
              encarregado (DPO) pelo e-mail abaixo.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">8. Segurança e incidentes</h2>
            <p className="mt-2">
              A autenticação e a autorização são verificadas no servidor e no banco de dados. Convites
              e links de redefinição usam tokens aleatórios com prazo, uso único, e apenas o hash fica
              armazenado. Endpoints sensíveis têm limite de tentativas e os dados de cada estúdio são
              isolados. Se ocorrer incidente de segurança relevante, comunicamos os titulares afetados e
              a ANPD, conforme a lei.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">9. Menores de idade</h2>
            <p className="mt-2">
              A plataforma é destinada a profissionais maiores de 18 anos. Não coletamos
              intencionalmente dados de menores; se isso ocorrer, avise o encarregado para que sejam
              removidos.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">10. Contato e encarregado (DPO)</h2>
            <p className="mt-2">
              Para exercer seus direitos ou tirar dúvidas, escreva para{" "}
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
