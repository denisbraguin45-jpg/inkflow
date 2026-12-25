import { prisma } from "@/lib/db";
import InviteManager from "@/components/admin/InviteManager";

export const dynamic = "force-dynamic";

export default async function AdminInvitesPage() {
  const invitations = await prisma.invitation.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Convites</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Convidar um usuário</h1>
        <p className="mt-2 text-sm text-muted">
          O convite gera um link único, com prazo de 7 dias, que só pode ser usado uma vez. O usuário
          cria a própria senha e já entra com acesso aprovado.
        </p>
      </div>

      <InviteManager
        invitations={invitations.map((i) => ({
          id: i.id,
          email: i.email,
          kind: i.kind,
          studioName: i.studioName,
          expiresAt: i.expiresAt.toISOString(),
          acceptedAt: i.acceptedAt ? i.acceptedAt.toISOString() : null,
          revokedAt: i.revokedAt ? i.revokedAt.toISOString() : null,
          createdAt: i.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
