import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public/SiteChrome";
import RecoverForm from "@/components/RecoverForm";

export const metadata: Metadata = {
  title: "Recuperar senha — INKFLOW",
  description: "Redefina a senha da sua conta InkFlow.",
};

export const dynamic = "force-dynamic";

export default async function RecoverPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <PublicPageShell>
      <section className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Acesso à conta</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-cream">
          {token ? "Crie uma nova senha." : "Recuperar senha."}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          {token
            ? "Defina uma nova senha para entrar no InkFlow."
            : "Informe o e-mail da sua conta. Enviaremos um link seguro para você criar uma nova senha."}
        </p>
        <div className="mt-8">
          <RecoverForm token={token?.trim() || ""} />
        </div>
      </section>
    </PublicPageShell>
  );
}
