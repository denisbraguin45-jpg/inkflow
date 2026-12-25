import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { dateShort, whatsappLink } from "@/lib/format";
import ClientForm from "@/components/ClientForm";

export const dynamic = "force-dynamic";

export default async function ClientsPage() {
  const { studio, user } = await requireStudio();
  const clients = await prisma.client.findMany({
    where: { studioId: studio.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { projects: true } } },
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Clientes</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Quem está do outro lado do link</h1>
        <p className="mt-2 text-sm text-muted">Cadastro rápido: nome, WhatsApp e observações.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <ClientForm readOnly={isDemoEmail(user.email)} />

        <div>
          {clients.length === 0 ? (
            <div className="card px-6 py-14 text-center">
              <p className="font-display text-xl text-cream">Nenhum cliente cadastrado</p>
              <p className="mt-2 text-sm text-muted">Use o formulário ao lado para o primeiro cadastro.</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {clients.map((c) => (
                <div key={c.id} className="card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl text-cream">{c.name}</h2>
                    <span className="pill border-line text-muted">
                      {c._count.projects} {c._count.projects === 1 ? "projeto" : "projetos"}
                    </span>
                  </div>
                  {c.whatsapp ? (
                    <a
                      href={whatsappLink(c.whatsapp)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-sm text-copper hover:underline"
                    >
                      {c.whatsapp} · abrir WhatsApp
                    </a>
                  ) : (
                    <p className="mt-2 text-sm text-muted">Sem WhatsApp</p>
                  )}
                  {c.notes && <p className="mt-3 text-sm leading-relaxed text-muted">{c.notes}</p>}
                  <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Cliente desde {dateShort(c.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
