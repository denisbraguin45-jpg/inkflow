import type { BodyParams } from "./bodyParams";

/** Âncora na malha: triângulo + coordenadas baricêntricas (u, v, w). */
export interface AnchorInput {
  faceIndex: number;
  u: number;
  v: number;
  w: number;
}

export interface TattooData {
  id: string;
  assetId: string;
  assetName: string;
  assetUrl: string;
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
}

export interface SnapshotTattoo extends Omit<TattooData, "assetId"> {
  assetId?: string;
}

export interface QuoteSnapshot {
  version: 1;
  studio: { name: string; whatsapp: string };
  client: { name: string };
  projectName: string;
  body: BodyParams;
  tattoos: SnapshotTattoo[];
  quote: {
    region: string;
    dimensions: string;
    style: string;
    complexity: string;
    complexityLabel: string;
    hours: number;
    sessions: number;
    notes: string;
    validUntil: string;
    price: number;
    /** Campo legado: não é mais enviado ao link público. */
    hourlyRate?: number;
    currency: "BRL";
  };
  createdAt: string;
}

export interface AssetLite {
  id: string;
  name: string;
  category: string;
  favorite: boolean;
  mime: string;
  width: number;
  height: number;
  /** URL própria quando o desenho ainda não foi copiado para a biblioteca do estúdio (modelos prontos). */
  url?: string;
}
