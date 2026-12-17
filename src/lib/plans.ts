export interface PlanLimits {
  label: string;
  priceLabel: string;
  activeProjects: number;
  assets: number;
  users: number;
}

export const PLANS: Record<string, PlanLimits> = {
  founder: { label: "Fundador", priceLabel: "R$ 39/mês congelado", activeProjects: 50, assets: 300, users: 1 },
  solo: { label: "Solo", priceLabel: "R$ 49/mês", activeProjects: 50, assets: 300, users: 1 },
  pro: { label: "Pro", priceLabel: "R$ 89/mês", activeProjects: 500, assets: 1000, users: 1 },
  studio: { label: "Studio", priceLabel: "R$ 199/mês", activeProjects: 2000, assets: 3000, users: 5 },
};

export function planFor(planId: string): PlanLimits {
  return PLANS[planId] ?? PLANS.founder;
}

export const MAX_TATTOOS_PER_PROJECT = 10;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 2048;
