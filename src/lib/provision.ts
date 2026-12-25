import { prisma } from "./db";
import { ensurePriceSettings } from "./studio";

/** Plano inicial de um estúdio recém-aprovado. O administrador pode trocar depois. */
export const DEFAULT_NEW_PLAN = "trial";

/**
 * Garante que o usuário tenha um estúdio (organização) próprio, com configuração de preços,
 * vínculo de proprietário e assinatura inicial. O Studio existente é reaproveitado.
 */
export async function ensureUserStudio(userId: string, studioName: string) {
  const membership = await prisma.studioMember.findFirst({
    where: { userId },
    include: { studio: { include: { priceSettings: true } } },
    orderBy: { createdAt: "asc" },
  });
  if (membership) {
    if (!membership.studio.priceSettings) await ensurePriceSettings(membership.studio.id);
    return membership.studio;
  }

  const cleanName = studioName.trim().slice(0, 100) || "Meu estúdio";
  const studio = await prisma.studio.create({ data: { name: cleanName, plan: DEFAULT_NEW_PLAN } });
  await ensurePriceSettings(studio.id);
  await prisma.studioMember.create({ data: { studioId: studio.id, userId, role: "owner" } });
  const planExists = await prisma.plan.findUnique({ where: { id: DEFAULT_NEW_PLAN } });
  if (planExists) {
    await prisma.subscription.create({
      data: { organizationId: studio.id, planId: DEFAULT_NEW_PLAN, status: "active", startsAt: new Date() },
    });
  }
  return studio;
}

export function studioNameFromPerson(name: string, email: string): string {
  const base = name.trim() || email.split("@")[0].replace(/[._-]+/g, " ").trim();
  const label = base
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
  return `Estúdio ${label || "INKFLOW"}`;
}
