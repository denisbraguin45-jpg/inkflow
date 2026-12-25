import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/SiteChrome";
import AccessRequestForm from "@/components/AccessRequestForm";

export const metadata: Metadata = {
  title: "Solicitar acesso — INKFLOW",
  description: "Peça acesso ao InkFlow para o seu estúdio de tatuagem.",
};

export default function AccessRequestPage() {
  return (
    <PublicPageShell>
      <section className="mx-auto grid max-w-5xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Acesso controlado</p>
          <h1 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">
            Solicite acesso ao InkFlow.
          </h1>
          <p className="mt-5 text-[16px] leading-relaxed text-muted">
            Preencha seus dados e os do estúdio. O administrador analisa cada pedido e libera o
            acesso manualmente. Quando aprovado, você recebe um link para criar sua senha.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-muted">
            {[
              "Análise individual de cada estúdio.",
              "Link de ativação com prazo e uso único.",
              "Seus projetos, desenhos e propostas ficam isolados no seu estúdio.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-copper" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-muted">
            Já tem acesso?{" "}
            <Link href="/login" className="text-copper hover:underline">
              Entre pela tela de login
            </Link>
            .
          </p>
        </div>
        <AccessRequestForm />
      </section>
    </PublicPageShell>
  );
}
