export type Gender = "male" | "female";
export type BodyPreset = "magro" | "atletico" | "plus" | "superman" | "modelo" | "custom";

export interface BodyParams {
  gender: Gender;
  preset: BodyPreset;
  mass: number;
  muscle: number;
  heightCm: number;
  skinTone: string;
}

export const DEFAULT_BODY: BodyParams = {
  gender: "female",
  preset: "modelo",
  mass: 0.18,
  muscle: 0.48,
  heightCm: 172,
  skinTone: "clara",
};

export const HEIGHT_RANGE = { min: 150, max: 200 };

export const SKIN_TONES: { id: string; label: string; hex: string }[] = [
  { id: "porcelana", label: "Porcelana", hex: "#ece4da" },
  { id: "clara", label: "Clara", hex: "#e2bfa4" },
  { id: "natural", label: "Natural", hex: "#c89672" },
  { id: "morena", label: "Morena", hex: "#9b6a4b" },
  { id: "retinta", label: "Retinta", hex: "#5f4030" },
];

export function skinHex(id: string): string {
  return SKIN_TONES.find((t) => t.id === id)?.hex ?? "#ece4da";
}

export const BODY_PRESETS: Record<Exclude<BodyPreset, "custom">, { label: string; mass: number; muscle: number }> = {
  magro: { label: "Magro", mass: 0.15, muscle: 0.25 },
  atletico: { label: "Atlético", mass: 0.35, muscle: 0.8 },
  plus: { label: "Plus", mass: 0.9, muscle: 0.3 },
  superman: { label: "Superman", mass: 0.3, muscle: 0.95 },
  modelo: { label: "Modelo", mass: 0.18, muscle: 0.48 },
};

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function normalizeBody(input: Partial<BodyParams> | null | undefined): BodyParams {
  const src = input ?? {};
  const gender: Gender = src.gender === "male" ? "male" : "female";
  const presets = Object.keys(BODY_PRESETS);
  const preset: BodyPreset = presets.includes(src.preset ?? "")
    ? (src.preset as BodyPreset)
    : "custom";
  return {
    gender,
    preset,
    mass: clamp(typeof src.mass === "number" ? src.mass : DEFAULT_BODY.mass, 0, 1),
    muscle: clamp(typeof src.muscle === "number" ? src.muscle : DEFAULT_BODY.muscle, 0, 1),
    heightCm: clamp(typeof src.heightCm === "number" ? src.heightCm : DEFAULT_BODY.heightCm, HEIGHT_RANGE.min, HEIGHT_RANGE.max),
    skinTone: SKIN_TONES.some((t) => t.id === src.skinTone) ? (src.skinTone as string) : DEFAULT_BODY.skinTone,
  };
}

export function presetValues(preset: Exclude<BodyPreset, "custom">) {
  return { preset, ...BODY_PRESETS[preset] };
}
