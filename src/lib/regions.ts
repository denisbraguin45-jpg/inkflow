export interface RegionView {
  id: string;
  label: string;
  /** Nome da região usado no cálculo de preço (padrões do estúdio). */
  quoteRegion?: string;
  target: [number, number, number];
  offset: [number, number, number];
}

/**
 * Alvos de câmera para o boneco na A-pose relaxada (braços a ~35° do tronco).
 * Valores em metros para ~1,70 m; a câmera escala junto com a altura.
 * No modelo, o lado direito do corpo fica em x negativo.
 */
export const REGION_VIEWS: RegionView[] = [
  { id: "bracos_d", label: "Braço direito", quoteRegion: "Braços", target: [-0.28, 1.3, 0.0], offset: [-0.34, 0.14, 1.0] },
  { id: "bracos_e", label: "Braço esquerdo", quoteRegion: "Braços", target: [0.28, 1.3, 0.0], offset: [0.34, 0.14, 1.0] },
  { id: "antebracos_d", label: "Antebraço direito", quoteRegion: "Antebraços", target: [-0.42, 1.09, 0.02], offset: [-0.36, 0.1, 0.9] },
  { id: "antebracos_e", label: "Antebraço esquerdo", quoteRegion: "Antebraços", target: [0.42, 1.09, 0.02], offset: [0.36, 0.1, 0.9] },
  { id: "ombros_d", label: "Ombro direito", quoteRegion: "Ombros", target: [-0.17, 1.41, 0.02], offset: [-0.28, 0.2, 1.1] },
  { id: "ombros_e", label: "Ombro esquerdo", quoteRegion: "Ombros", target: [0.17, 1.41, 0.02], offset: [0.28, 0.2, 1.1] },
  { id: "maos_d", label: "Mão direita", quoteRegion: "Mãos", target: [-0.53, 0.93, 0.05], offset: [-0.34, 0.08, 0.85] },
  { id: "maos_e", label: "Mão esquerda", quoteRegion: "Mãos", target: [0.53, 0.93, 0.05], offset: [0.34, 0.08, 0.85] },
  { id: "peito", label: "Peito", quoteRegion: "Peito", target: [0, 1.28, 0.05], offset: [0, 0.05, 1.55] },
  { id: "costas", label: "Costas", quoteRegion: "Costas", target: [0, 1.28, -0.04], offset: [0, 0.08, -1.6] },
  { id: "abdomen", label: "Abdômen", quoteRegion: "Abdômen", target: [0, 1.05, 0.05], offset: [0, 0.02, 1.45] },
  { id: "pescoco", label: "Pescoço", quoteRegion: "Pescoço", target: [0, 1.47, 0.02], offset: [0.25, 0.08, 1.05] },
  { id: "pernas", label: "Pernas", quoteRegion: "Pernas", target: [0, 0.5, 0.03], offset: [0.6, 0.2, 1.85] },
  { id: "coxas", label: "Coxas", quoteRegion: "Coxas", target: [0, 0.72, 0.04], offset: [0.52, 0.1, 1.45] },
  { id: "panturrilhas", label: "Panturrilhas", quoteRegion: "Panturrilhas", target: [0, 0.3, 0.01], offset: [0.52, 0.08, 1.25] },
  { id: "pes", label: "Pés", quoteRegion: "Pés", target: [0, 0.06, 0.05], offset: [0.48, 0.32, 1.1] },
  { id: "rosto", label: "Rosto", target: [0, 1.585, 0.03], offset: [0.05, 0.02, 0.58] },
];

export const REGION_SCALE_CM = 170;

/** tangente de meio FOV da câmera (34°) */
const TAN_HALF_FOV = Math.tan((34 * Math.PI) / 360);

/**
 * Altura do enquadramento da câmera (cm). É fixa, independente da altura do
 * corpo, para que ir de 150 a 200 cm mude o tamanho aparente na tela.
 */
const FRAME_HEIGHT_CM = 200;

/**
 * Câmera padrão de corpo inteiro. O enquadramento é o mesmo para qualquer
 * altura: o corpo mais alto ocupa mais a tela, e o mais baixo ocupa menos.
 * Em painéis estreitos ela afasta o suficiente para não cortar os braços em A.
 */
export function defaultCamera(aspect = 1): { target: [number, number, number]; position: [number, number, number] } {
  const h = FRAME_HEIGHT_CM / 100;
  // braços em A-pose (~35° do tronco): largura ≈ 0,68 × altura, com folga lateral
  const fitHeight = (h * 1.16) / (2 * TAN_HALF_FOV);
  const fitWidth = (h * 0.72) / (2 * TAN_HALF_FOV * Math.max(0.25, aspect));
  const d = Math.max(fitHeight, fitWidth);
  return {
    target: [0, h * 0.5, 0],
    position: [0, h * 0.55, d],
  };
}

/**
 * Câmera da vitrine da página inicial: mesmo enquadramento de corpo inteiro,
 * mas com o corpo levantado na tela para os pés não ficarem atrás da barra
 * de status nem dos atalhos abaixo do visualizador.
 */
export function showcaseCamera(aspect = 1): { target: [number, number, number]; position: [number, number, number] } {
  const h = FRAME_HEIGHT_CM / 100;
  const fitHeight = (h * 1.16) / (2 * TAN_HALF_FOV);
  const fitWidth = (h * 0.72) / (2 * TAN_HALF_FOV * Math.max(0.25, aspect));
  const d = Math.max(fitHeight, fitWidth);
  return {
    target: [0, h * 0.34, 0],
    position: [0, h * 0.42, d],
  };
}

export function regionLabel(id: string): string {
  return REGION_VIEWS.find((r) => r.id === id)?.label ?? id;
}

export function regionIdFromLabel(label: string): string | undefined {
  return REGION_VIEWS.find((r) => r.label.toLowerCase() === label.toLowerCase())?.id;
}
