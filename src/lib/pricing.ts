export interface PriceSettingsData {
  hourlyRate: number;
  minPrice: number;
  complexity: Record<string, number>;
  styles: Record<string, number>;
  regions: Record<string, number>;
}

export const COMPLEXITY_LABELS: Record<string, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
};

export const DEFAULT_PRICE_SETTINGS: PriceSettingsData = {
  hourlyRate: 180,
  minPrice: 200,
  complexity: { baixa: 0.85, media: 1, alta: 1.25 },
  styles: {
    "Fine line": 1,
    "Old school": 1,
    Realismo: 1.35,
    Blackwork: 1.1,
    Aquarela: 1.15,
    Minimalista: 0.9,
  },
  regions: {
    Braços: 1,
    Antebraços: 1,
    Ombros: 1.05,
    Mãos: 1.2,
    Peito: 1.15,
    Costas: 1.25,
    Abdômen: 1.1,
    Pescoço: 1.3,
    Pernas: 1.05,
    Coxas: 1.15,
    Panturrilhas: 1,
    Pés: 1.25,
  },
};

function parseJsonRecord(value: string | null | undefined, fallback: Record<string, number>): Record<string, number> {
  if (!value) return { ...fallback };
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ...fallback };
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[k] = v;
    }
    return Object.keys(out).length ? out : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

export interface PriceSettingsRow {
  hourlyRate: number;
  minPrice: number;
  complexityJson: string;
  styleJson: string;
  regionJson: string;
}

export function settingsFromRow(row: PriceSettingsRow | null | undefined): PriceSettingsData {
  if (!row) return JSON.parse(JSON.stringify(DEFAULT_PRICE_SETTINGS)) as PriceSettingsData;
  return {
    hourlyRate: Number.isFinite(row.hourlyRate) ? row.hourlyRate : DEFAULT_PRICE_SETTINGS.hourlyRate,
    minPrice: Number.isFinite(row.minPrice) ? row.minPrice : DEFAULT_PRICE_SETTINGS.minPrice,
    complexity: parseJsonRecord(row.complexityJson, DEFAULT_PRICE_SETTINGS.complexity),
    styles: parseJsonRecord(row.styleJson, DEFAULT_PRICE_SETTINGS.styles),
    regions: parseJsonRecord(row.regionJson, DEFAULT_PRICE_SETTINGS.regions),
  };
}

export interface PriceInput {
  hours: number;
  hourlyRate: number;
  minPrice: number;
  complexityFactor: number;
  styleFactor: number;
  regionFactor: number;
}

export function roundMoney(v: number): number {
  return Math.round(v * 100) / 100;
}

/** horas × valor/hora × multiplicadores, nunca abaixo do mínimo do estúdio. */
export function computePrice(input: PriceInput): number {
  const hours = Number.isFinite(input.hours) && input.hours > 0 ? input.hours : 0;
  const base = hours * Math.max(0, input.hourlyRate);
  const withFactors =
    base * Math.max(0, input.complexityFactor) * Math.max(0, input.styleFactor) * Math.max(0, input.regionFactor);
  return roundMoney(Math.max(Math.max(0, input.minPrice), withFactors));
}

export function factorOf(record: Record<string, number>, key: string, fallback = 1): number {
  const v = record[key];
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : fallback;
}

export function quoteFactors(settings: PriceSettingsData, complexity: string, style: string, region: string) {
  return {
    complexityFactor: factorOf(settings.complexity, complexity, 1),
    styleFactor: factorOf(settings.styles, style, 1),
    regionFactor: factorOf(settings.regions, region, 1),
  };
}
