/**
 * Gera src/lib/landingTattoos.ts: a "boneca" da página inicial com várias artes
 * do catálogo CC0 aplicadas no corpo. As âncoras são calculadas por raycast na
 * malha com morphs (mesma função do seed), então ficam presas ao corpo.
 *
 * Uso: npx tsx scripts/build-landing-tattoos.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { resolveAnchorByRay, type ResolvedAnchor } from "../src/lib/bodyAnchor";
import { parseBodyBin } from "../src/lib/bodyMorph";
import { DEFAULT_BODY, type BodyParams } from "../src/lib/bodyParams";
import { STARTER_TATTOOS } from "../src/lib/starterTattoos";

const BODY: BodyParams = { ...DEFAULT_BODY, gender: "female", preset: "modelo", heightCm: 165, skinTone: "clara" };

type Side = "front" | "back" | "left" | "right";

interface ShowcaseDef {
  /** slug do catálogo (starterTattoos) ou nome do arquivo em public/tattoos. */
  file: string;
  /** Ponto aproximado (metros) para o raio, na altura de 170 cm (escalado pela altura do corpo). */
  at: [number, number];
  side: Side;
  widthCm: number;
  heightCm: number;
  rotation?: number;
  tilt?: number;
  featured?: boolean;
}

const DEFS: ShowcaseDef[] = [
  // Frente · braço direito em A-pose desce para fora (~33°); arte acompanha o braço
  { file: "vintage/rosa-old-school.png", at: [-0.25, 1.27], side: "front", widthCm: 6.5, heightCm: 8.5, rotation: -33, featured: true },
  // Frente · antebraço esquerdo
  { file: "vintage/andorinha-friends.png", at: [0.39, 1.12], side: "front", widthCm: 5.5, heightCm: 6.5, rotation: 33, featured: true },
  { file: "black-tribal-butterfly-tattoo-design.png", at: [-0.31, 1.21], side: "front", widthCm: 5.5, heightCm: 5.5, rotation: -25 },
  { file: "floral-star-line-art.png", at: [0.13, 1.35], side: "front", widthCm: 4.5, heightCm: 4.5 },
  { file: "black-flourish-heart-with-swirling-scrolls.png", at: [0.02, 1.30], side: "front", widthCm: 6.5, heightCm: 7.5, featured: true },
  { file: "abstract-hummingbird-and-flower-line-art.png", at: [-0.06, 1.09], side: "front", widthCm: 7, heightCm: 9, rotation: 12, featured: true },
  { file: "celtic-knotwork-crescent-moon.png", at: [0.08, 0.94], side: "front", widthCm: 5, heightCm: 6, rotation: -10 },
  { file: "detailed-black-and-white-swallowtail-butterfly.png", at: [0.11, 0.78], side: "front", widthCm: 11, heightCm: 10 },
  { file: "rose-illustration.png", at: [-0.10, 0.67], side: "front", widthCm: 9, heightCm: 12, featured: true },
  { file: "crescent-moon-wolf.png", at: [-0.14, 0.36], side: "front", widthCm: 6, heightCm: 8 },
  { file: "vintage/navio-vela.png", at: [0.13, 0.36], side: "front", widthCm: 7, heightCm: 9 },
  // Costas
  { file: "japanese-dragon-vector-image.png", at: [0, 1.20], side: "back", widthCm: 16, heightCm: 20 },
  { file: "black-heraldic-eagle-with-spread-wings.png", at: [-0.11, 1.33], side: "back", widthCm: 9, heightCm: 9 },
  { file: "black-and-white-sugar-skull-with-floral-ornaments.png", at: [0.09, 0.57], side: "back", widthCm: 11, heightCm: 13 },
];

function loadBodyData() {
  const raw = readFileSync(path.join(process.cwd(), "public", "models", "body.bin"));
  return parseBodyBin(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
}

const data = loadBodyData();

function rayFor(side: Side, x: number, y: number, k: number): { origin: [number, number, number]; dir: [number, number, number] } {
  const X = x * k;
  const Y = y * k;
  if (side === "front") return { origin: [X, Y, 2.5], dir: [0, 0, -1] };
  if (side === "back") return { origin: [X, Y, -2.5], dir: [0, 0, 1] };
  if (side === "left") return { origin: [2.5, Y, X], dir: [-1, 0, 0] };
  return { origin: [-2.5, Y, X], dir: [1, 0, 0] };
}

function anchorAt(def: ShowcaseDef): ResolvedAnchor {
  const k = BODY.heightCm / 170;
  const offsets: [number, number][] = [
    [0, 0],
    [0, 0.02],
    [0, -0.02],
    [0.02, 0],
    [-0.02, 0],
    [0.04, 0],
    [-0.04, 0],
    [0, 0.04],
    [0, -0.04],
    [0.03, 0.03],
    [-0.03, 0.03],
    [0.03, -0.03],
    [-0.03, -0.03],
  ];
  let lastErr: unknown = null;
  for (const [dx, dy] of offsets) {
    const ray = rayFor(def.side, def.at[0] + dx, def.at[1] + dy, k);
    try {
      return resolveAnchorByRay(data, BODY, ray.origin, ray.dir);
    } catch (e) {
      lastErr = e;
    }
  }
  throw new Error(`Sem superfície para ${def.file} em ${JSON.stringify(def.at)} (${def.side}): ${String(lastErr)}`);
}

const entries = DEFS.map((def) => {
  const starter = STARTER_TATTOOS.find((t) => t.file === def.file);
  if (!starter) throw new Error(`Arte fora do catálogo: ${def.file}`);
  const a = anchorAt(def);
  return {
    id: `landing:${starter.slug}`,
    name: starter.name,
    assetUrl: `/tattoos/${starter.file}`,
    faceIndex: a.faceIndex,
    baryU: +a.u.toFixed(6),
    baryV: +a.v.toFixed(6),
    baryW: +a.w.toFixed(6),
    widthCm: def.widthCm,
    heightCm: def.heightCm,
    rotation: def.rotation ?? 0,
    tilt: def.tilt ?? 0,
    opacity: 1,
    visible: true,
    featured: def.featured === true,
  };
});

const out = `// Gerado por scripts/build-landing-tattoos.ts — não editar à mão.
// Corpo e artes da seção de apresentação da página inicial (catálogo CC0).

import type { BodyParams } from "./bodyParams";

export interface LandingTattoo {
  id: string;
  name: string;
  assetUrl: string;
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
  /** Aparece como atalho de câmera sobre a boneca. */
  featured: boolean;
}

export const LANDING_BODY: BodyParams = ${JSON.stringify(BODY, null, 2)};

export const LANDING_TATTOOS: LandingTattoo[] = ${JSON.stringify(entries, null, 2)};
`;

writeFileSync(path.join(process.cwd(), "src", "lib", "landingTattoos.ts"), out);
console.log(`OK: ${entries.length} artes no corpo.`);
for (const e of entries) console.log(`${e.name.padEnd(32)} face=${e.faceIndex}`);
