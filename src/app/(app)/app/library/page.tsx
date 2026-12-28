import { requireStudio } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { planFor } from "@/lib/plans";
import { starterAssetLites } from "@/lib/starterTattoos";
import LibraryClient from "@/components/LibraryClient";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const { studio, user } = await requireStudio();
  const [assets, planCount] = await Promise.all([
    prisma.tattooAsset.findMany({
      where: { studioId: studio.id },
      orderBy: [{ favorite: "desc" }, { createdAt: "desc" }],
      include: { _count: { select: { projectItems: true } } },
    }),
    prisma.tattooAsset.count({ where: { studioId: studio.id } }),
  ]);
  const plan = planFor(studio.plan);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Biblioteca</p>
        <h1 className="mt-2 font-display text-3xl text-cream sm:text-4xl">Seus desenhos, prontos para o corpo</h1>
        <p className="mt-2 text-sm text-muted">
          Upload em PNG (ideal com fundo transparente) ou JPG. Cada estúdio vê somente a própria biblioteca.
        </p>
      </div>

      <LibraryClient
        assets={assets.map((a) => ({
          id: a.id,
          name: a.name,
          category: a.category,
          favorite: a.favorite,
          width: a.width,
          height: a.height,
          usage: a._count.projectItems,
          createdAt: a.createdAt.toISOString(),
        }))}
        used={planCount}
        limit={plan.assets}
        starterTattoos={starterAssetLites()}
        readOnly={isDemoEmail(user.email)}
      />
    </div>
  );
}
