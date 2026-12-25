import Link from "next/link";
import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dateShort } from "@/lib/format";
import { BODY_PRESETS, SKIN_TONES } from "@/lib/bodyParams";
import { isDemoEmail } from "@/lib/demo";
import { StatusPill } from "@/components/ui";
import NewProjectForm from "@/components/NewProjectForm";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { studio, user } = await requireStudio();
  const studioId = studio.id;
  const [projects, clients] = await Promise.all([
    prisma.project.findMany({
      where: { studioId },
      orderBy: { updatedAt: "desc" },
      include: {
        client: true,
        tattoos: { select: { id: true } },
        quotes: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
    prisma.client.findMany({ where: { studioId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Projetos</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Simulações e orçamentos</h1>
        <p className="mt-2 text-sm text-muted">
          Cada projeto guarda o corpo, as tatuagens em centímetros e o orçamento pronto para enviar.
        </p>
      </div>

      <NewProjectForm clients={clients} readOnly={isDemoEmail(user.email)} />

      {projects.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="font-display text-xl text-cream">Nenhum projeto ainda</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Dê um nome ao primeiro projeto acima. O editor abre com o corpo 3D e a biblioteca de desenhos.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const presetLabel =
              p.bodyPreset === "custom" ? "Personalizado" : (BODY_PRESETS[p.bodyPreset as keyof typeof BODY_PRESETS]?.label ?? p.bodyPreset);
            const toneLabel = SKIN_TONES.find((t) => t.id === p.skinTone)?.label ?? p.skinTone;
            const q = p.quotes[0];
            return (
              <Link
                key={p.id}
                href={`/app/projects/${p.id}`}
                className="card group flex flex-col p-5 transition hover:border-copper/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl text-cream group-hover:text-copper">{p.name}</h2>
                    <p className="mt-1 truncate text-sm text-muted">{p.client?.name ?? "Sem cliente"}</p>
                  </div>
                  {q ? <StatusPill status={q.status} /> : <span className="pill border-line text-muted">Sem orçamento</span>}
                </div>
                <div className="mt-5 flex flex-wrap gap-1.5 text-[11px] text-muted">
                  <span className="pill border-line">{p.bodyGender === "male" ? "Masculino" : "Feminino"}</span>
                  <span className="pill border-line">{presetLabel}</span>
                  <span className="pill border-line">{Math.round(p.heightCm)} cm</span>
                  <span className="pill border-line">{toneLabel}</span>
                  <span className="pill border-line">
                    {p.tattoos.length} {p.tattoos.length === 1 ? "tatuagem" : "tatuagens"}
                  </span>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                  <span>Atualizado em {dateShort(p.updatedAt)}</span>
                  <span className="text-copper">Abrir editor →</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
