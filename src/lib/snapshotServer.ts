import { randomBytes } from "node:crypto";
import { normalizeBody } from "./bodyParams";
import { COMPLEXITY_LABELS, computePrice, quoteFactors, roundMoney, settingsFromRow, type PriceSettingsData } from "./pricing";
import { uploadToDataUrl } from "./storage";
import type { QuoteSnapshot, SnapshotTattoo } from "./types";

export interface QuoteFields {
  region: string;
  dimensions: string;
  style: string;
  complexity: string;
  hours: number;
  sessions: number;
  notes: string;
  validUntil: string;
  finalPrice: number | null;
}

function str(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function num(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeQuoteFields(raw: Record<string, unknown>): QuoteFields {
  const complexity = ["baixa", "media", "alta"].includes(String(raw.complexity)) ? String(raw.complexity) : "media";
  const hours = Math.min(200, Math.max(0.25, num(raw.hours, 2)));
  const sessions = Math.min(50, Math.max(1, Math.round(num(raw.sessions, 1))));
  const rawFinal = raw.finalPrice;
  const hasFinal = rawFinal !== null && rawFinal !== undefined && rawFinal !== "" && Number.isFinite(Number(rawFinal)) && Number(rawFinal) > 0;
  let validUntil = str(raw.validUntil, 10);
  if (validUntil && !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)) validUntil = "";
  return {
    region: str(raw.region, 80) || "Não informada",
    dimensions: str(raw.dimensions, 100),
    style: str(raw.style, 60) || "Fine line",
    complexity,
    hours,
    sessions,
    notes: str(raw.notes, 2000),
    validUntil,
    finalPrice: hasFinal ? roundMoney(Number(raw.finalPrice)) : null,
  };
}

export function priceQuote(settings: PriceSettingsData, fields: QuoteFields) {
  const factors = quoteFactors(settings, fields.complexity, fields.style, fields.region);
  const computed = computePrice({
    hours: fields.hours,
    hourlyRate: settings.hourlyRate,
    minPrice: settings.minPrice,
    ...factors,
  });
  const finalPrice = fields.finalPrice && fields.finalPrice > 0 ? roundMoney(fields.finalPrice) : computed;
  return { factors, computedPrice: computed, finalPrice };
}

export function newQuoteToken(): string {
  return randomBytes(18).toString("base64url");
}

export interface SnapshotAssetInput {
  mime: string;
  fileName: string;
}

export interface SnapshotTattooInput {
  id: string;
  assetId: string;
  assetName: string;
  sortOrder: number;
  faceIndex: number;
  baryU: number;
  baryV: number;
  baryW: number;
  widthCm: number;
  heightCm: number;
  rotation: number;
  tilt: number;
  opacity: number;
  visible: boolean;
  asset: SnapshotAssetInput;
}

export interface SnapshotProjectInput {
  name: string;
  bodyGender: string;
  bodyPreset: string;
  bodyMass: number;
  bodyMuscle: number;
  heightCm: number;
  skinTone: string;
  tattoos: SnapshotTattooInput[];
}

export interface SnapshotQuoteInput {
  region: string;
  dimensions: string;
  style: string;
  complexity: string;
  hours: number;
  sessions: number;
  notes: string;
  validUntil: string;
  price: number;
  hourlyRate: number;
}

/** Monta o snapshot imutável: modelo, âncoras, imagens (data URL), preços e textos. */
export async function buildQuoteSnapshot(args: {
  studio: { name: string; whatsapp: string };
  clientName: string;
  project: SnapshotProjectInput;
  quote: SnapshotQuoteInput;
}): Promise<QuoteSnapshot> {
  const { studio, clientName, project, quote } = args;
  const ordered = [...project.tattoos].sort((a, b) => a.sortOrder - b.sortOrder);
  const tattoos: SnapshotTattoo[] = [];
  for (const t of ordered) {
    if (!t.visible || t.faceIndex < 0) continue;
    let assetUrl = "";
    try {
      assetUrl = await uploadToDataUrl(t.asset.fileName, t.asset.mime);
    } catch {
      continue;
    }
    tattoos.push({
      id: t.id,
      assetId: t.assetId,
      assetName: t.assetName,
      assetUrl,
      sortOrder: t.sortOrder,
      faceIndex: t.faceIndex,
      baryU: t.baryU,
      baryV: t.baryV,
      baryW: t.baryW,
      widthCm: t.widthCm,
      heightCm: t.heightCm,
      rotation: t.rotation,
      tilt: t.tilt,
      opacity: t.opacity,
      visible: t.visible,
    });
  }

  const firstName = (clientName || "Cliente").trim().split(/\s+/)[0] || "Cliente";
  return {
    version: 1,
    studio: { name: studio.name, whatsapp: studio.whatsapp },
    client: { name: firstName },
    projectName: project.name,
    body: normalizeBody({
      gender: project.bodyGender as "male" | "female",
      preset: project.bodyPreset as "magro" | "atletico" | "plus" | "custom",
      mass: project.bodyMass,
      muscle: project.bodyMuscle,
      heightCm: project.heightCm,
      skinTone: project.skinTone,
    }),
    tattoos,
    quote: {
      region: quote.region,
      dimensions: quote.dimensions,
      style: quote.style,
      complexity: quote.complexity,
      complexityLabel: COMPLEXITY_LABELS[quote.complexity] ?? quote.complexity,
      hours: quote.hours,
      sessions: quote.sessions,
      notes: quote.notes,
      validUntil: quote.validUntil,
      price: quote.price,
      currency: "BRL",
    },
    createdAt: new Date().toISOString(),
  };
}

/** Converte a linha do banco em inputs de preço (reutilizado por rotas e seed). */
export function quotePriceInput(settingsRow: Parameters<typeof settingsFromRow>[0], fields: QuoteFields) {
  const settings = settingsFromRow(settingsRow);
  return { settings, ...priceQuote(settings, fields) };
}
