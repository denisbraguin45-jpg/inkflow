import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/SiteChrome";
import ActivateForm from "@/components/ActivateForm";
import { hashToken } from "@/lib/access";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Ativar acesso — INKFLOW",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await prisma.invitation.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  const valid =
    invitation && !invitation.revokedAt && !invitation.acceptedAt && invitation.expiresAt > new Date();

  if (!valid || !invitation) {
    return (
      <PublicPageShell>
        <section className="mx-auto max-w-md px-5 py-20 text-center sm:py-28">
          <span className="pill border-amber-500/30 bg-amber-500/10 text-amber-300">Link indisponível</span>
          <h1 className="mt-5 font-display text-4xl leading-tight text-cream">
            Este link é inválido ou expirou.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Cada link de acesso pode ser usado uma única vez e tem prazo de validade. Peça um novo
            link ao administrador do InkFlow.
          </p>
          <Link href="/login" className="btn mt-7">
            Ir para o login
          </Link>
        </section>
      </PublicPageShell>
    );
  }

  const [user, org] = await Promise.all([
    prisma.user.findUnique({
      where: { email: invitation.email },
      include: { memberships: true },
    }),
    invitation.organizationId
      ? prisma.studio.findUnique({ where: { id: invitation.organizationId } })
      : Promise.resolve(null),
  ]);
  const needsStudio = !user?.memberships.length && !org;

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-md px-5 py-16 sm:py-24">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Ativação de acesso</p>
        <h1 className="mt-4 font-display text-4xl leading-tight text-cream">
          {invitation.kind === "admin"
            ? "Ative seu acesso de administrador."
            : invitation.kind === "approval"
              ? "Seu acesso foi aprovado."
              : "Você foi convidado para o InkFlow."}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Crie sua senha para ativar a conta <span className="text-cream">{invitation.email}</span>. Este
          link só pode ser usado uma vez.
        </p>
        <div className="mt-8">
          <ActivateForm
            token={token}
            email={invitation.email}
            defaultName={user?.name ?? ""}
            defaultPhone={user?.phone ?? ""}
            defaultStudioName={invitation.studioName || org?.name || ""}
            needsStudio={needsStudio}
          />
        </div>
      </section>
    </PublicPageShell>
  );
}
