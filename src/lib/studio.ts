import { prisma } from "./db";
import { DEFAULT_PRICE_SETTINGS } from "./pricing";

/** Garante que o estúdio tenha configuração de preços (cria os padrões se faltar). */
export async function ensurePriceSettings(studioId: string) {
  const existing = await prisma.priceSettings.findUnique({ where: { studioId } });
  if (existing) return existing;
  return prisma.priceSettings.create({
    data: {
      studioId,
      hourlyRate: DEFAULT_PRICE_SETTINGS.hourlyRate,
      minPrice: DEFAULT_PRICE_SETTINGS.minPrice,
      complexityJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.complexity),
      styleJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.styles),
      regionJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.regions),
    },
  });
}
