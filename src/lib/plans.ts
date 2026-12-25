export interface PlanLimits {
  label: string;
  priceLabel: string;
  description: string;
  activeProjects: number;
  assets: number;
  users: number;
}

/** Planos comerciais. A tabela Plan do banco guarda a mesma estrutura para o admin editar a atribuição. */
export const PLANS: Record<string, PlanLimits> = {
  founder: {
    label: "Fundador",
    priceLabel: "R$ 300 de implantação + R$ 100/mês",
    description: "Implantação de R$ 300 (configuração e treinamento) + R$ 100 por mês de uso, combinados diretamente com o estúdio.",
    activeProjects: 50,
    assets: 300,
    users: 1,
  },
  trial: {
    label: "Free / Trial",
    priceLabel: "Gratuito",
    description: "Para conhecer a plataforma: projetos e desenhos com limite reduzido.",
    activeProjects: 5,
    assets: 20,
    users: 1,
  },
  starter: {
    label: "Starter",
    priceLabel: "R$ 49/mês",
    description: "Para o tatuador autônomo organizar projetos, desenhos e propostas.",
    activeProjects: 50,
    assets: 300,
    users: 1,
  },
  pro: {
    label: "Pro",
    priceLabel: "R$ 89/mês",
    description: "Mais projetos, mais desenhos e até 3 usuários no estúdio.",
    activeProjects: 500,
    assets: 1000,
    users: 3,
  },
  studio: {
    label: "Studio",
    priceLabel: "R$ 199/mês",
    description: "Para estúdios com equipe: até 5 usuários e biblioteca ampliada.",
    activeProjects: 2000,
    assets: 3000,
    users: 5,
  },
  enterprise: {
    label: "Enterprise",
    priceLabel: "Sob consulta",
    description: "Limites e recursos sob medida para operações maiores.",
    activeProjects: 100000,
    assets: 100000,
    users: 100,
  },
};

/** Ordem para exibir no painel administrativo. */
export const PLAN_KEYS = ["trial", "starter", "pro", "studio", "enterprise"] as const;

export function planFor(planId: string): PlanLimits {
  return PLANS[planId] ?? PLANS.trial;
}

export const MAX_TATTOOS_PER_PROJECT = 10;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_SIDE = 2048;
