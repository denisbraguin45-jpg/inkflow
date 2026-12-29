import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** O simulador 3D vive no editor do projeto: abre o projeto mais recente do estúdio. */
export default async function SimulatorPage({
  searchParams,
}: {
  searchParams: Promise<{ vitrine?: string | string[] }>;
}) {
  const { studio } = await requireStudio();
  const params = await searchParams;
  const vitrine = (Array.isArray(params.vitrine) ? params.vitrine[0] : params.vitrine) === "1";
  const latest = await prisma.project.findFirst({
    where: { studioId: studio.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true },
  });
  if (latest) redirect(`/app/projects/${latest.id}${vitrine ? "?vitrine=1" : ""}`);

  return (
    <div className="card px-6 py-14 text-center">
      <p className="font-display text-2xl text-cream">Abra o simulador 3D</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
        O simulador fica dentro de cada projeto. Crie o primeiro projeto para abrir o corpo 3D e
        enviar um desenho para a pele.
      </p>
      <Link href="/app/projects" className="btn-primary mt-6">
        Criar projeto
      </Link>
    </div>
  );
}
