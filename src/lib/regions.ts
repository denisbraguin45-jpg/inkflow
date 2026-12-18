export interface RegionView {
  id: string;
  label: string;
  target: [number, number, number];
  offset: [number, number, number];
}

/**
 * Alvos de câmera para o boneco com os braços abertos (pose aberta).
 * Valores em metros para ~1,70 m; a câmera escala junto com a altura.
 */
export const REGION_VIEWS: RegionView[] = [
  { id: "bracos", label: "Braços", target: [0.36, 1.335, 0.02], offset: [0.3, 0.22, 1.15] },
  { id: "antebracos", label: "Antebraços", target: [0.525, 1.31, 0.075], offset: [0.3, 0.16, 1.0] },
  { id: "ombros", label: "Ombros", target: [0.17, 1.41, 0.02], offset: [0.28, 0.2, 1.1] },
  { id: "maos", label: "Mãos", target: [0.71, 1.265, 0.26], offset: [0.28, 0.12, 0.95] },
  { id: "peito", label: "Peito", target: [0, 1.28, 0.05], offset: [0, 0.05, 1.55] },
  { id: "costas", label: "Costas", target: [0, 1.28, -0.04], offset: [0, 0.08, -1.6] },
  { id: "abdomen", label: "Abdômen", target: [0, 1.05, 0.05], offset: [0, 0.02, 1.45] },
  { id: "pescoco", label: "Pescoço", target: [0, 1.47, 0.02], offset: [0.25, 0.08, 1.05] },
  { id: "pernas", label: "Pernas", target: [0, 0.5, 0.03], offset: [0.6, 0.2, 1.85] },
  { id: "coxas", label: "Coxas", target: [0, 0.72, 0.04], offset: [0.52, 0.1, 1.45] },
  { id: "panturrilhas", label: "Panturrilhas", target: [0, 0.3, 0.01], offset: [0.52, 0.08, 1.25] },
  { id: "pes", label: "Pés", target: [0, 0.06, 0.05], offset: [0.48, 0.32, 1.1] },
];

export const REGION_SCALE_CM = 170;

/** tangente de meio FOV da câmera (34°) */
const TAN_HALF_FOV = Math.tan((34 * Math.PI) / 360);

/**
 * Câmera padrão de corpo inteiro, proporcional à altura e ao aspecto da tela.
 * Em painéis estreitos ela afasta o suficiente para não cortar os braços em A.
 */
export function defaultCamera(
  heightCm: number,
  aspect = 1,
): { target: [number, number, number]; position: [number, number, number] } {
  const h = heightCm / 100;
  const k = heightCm / 168;
  // envergadura com os braços abertos ≈ 0,93 × altura, com folga lateral
  const fitHeight = (h * 1.16) / (2 * TAN_HALF_FOV);
  const fitWidth = (h * 1.0) / (2 * TAN_HALF_FOV * Math.max(0.25, aspect));
  const d = Math.max(fitHeight, fitWidth);
  return {
    target: [0, h * 0.5, 0.01 * k],
    position: [0, h * 0.55, d],
  };
}

export function regionLabel(id: string): string {
  return REGION_VIEWS.find((r) => r.id === id)?.label ?? id;
}

export function regionIdFromLabel(label: string): string | undefined {
  return REGION_VIEWS.find((r) => r.label.toLowerCase() === label.toLowerCase())?.id;
}
