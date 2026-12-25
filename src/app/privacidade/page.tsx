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
        <p className="mt-3 text-xs text-muted">Última atualização: 24/12/2026</p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted">
          <section>
            <h2 className="font-display text-2xl text-cream">1. Dados que coletamos</h2>
            <p className="mt-2">
              Na solicitação de acesso e na ativação da conta: nome, e-mail, telefone e nome do
              estúdio. Durante o uso: projetos, desenhos, clientes, orçamentos, propostas e registros
              de acesso (data, último login e ações administrativas). A senha é guardada apenas como
              hash criptográfico.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">2. Para que usamos</h2>
            <p className="mt-2">
              Para analisar a solicitação de acesso, autenticar a conta, enviar e-mails de ativação e
              recuperação de senha, operar o aplicativo e permitir que o administrador libere,
              suspenda ou encerre contas. Os dados de cada estúdio são usados somente para a
              operação daquele estúdio.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">3. Compartilhamento</h2>
            <p className="mt-2">
              Os dados ficam hospedados em provedores de infraestrutura e banco de dados (Neon e
              Vercel) e podem ser enviados por provedor de e-mail transacional para entregar links de
              acesso. Não vendemos dados pessoais.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">4. Cookies</h2>
            <p className="mt-2">
              Usamos apenas um cookie essencial de sessão (httpOnly) para manter você conectado. Não
              há cookies de publicidade nem rastreamento de terceiros.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">5. Retenção e exclusão</h2>
            <p className="mt-2">
              Os dados são mantidos enquanto a conta estiver ativa. Quando o administrador exclui uma
              conta conforme a política de retenção, os dados pessoais e os dados do estúdio
              vinculados são removidos do banco, salvo registros necessários para cumprir obrigação
              legal ou segurança. Registros administrativos podem manter o identificador da ação sem
              dados sensíveis.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">6. Seus direitos</h2>
            <p className="mt-2">
              Conforme a LGPD, você pode pedir confirmação de tratamento, acesso, correção, exclusão e
              portabilidade dos seus dados, além de informações sobre compartilhamento. Use o e-mail
              de contato abaixo.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">7. Segurança</h2>
            <p className="mt-2">
              A autenticação e a autorização são verificadas no servidor e no banco de dados. Convites
              e links de redefinição usam tokens aleatórios com prazo, uso único e apenas o hash
              fica armazenado. Endpoints sensíveis têm limite de tentativas.
            </p>
          </section>
          <section>
            <h2 className="font-display text-2xl text-cream">8. Contato</h2>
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
