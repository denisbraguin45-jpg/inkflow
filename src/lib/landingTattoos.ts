// Gerado por scripts/build-landing-tattoos.ts — não editar à mão.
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

export const LANDING_BODY: BodyParams = {
  "gender": "female",
  "preset": "modelo",
  "mass": 0.18,
  "muscle": 0.48,
  "heightCm": 165,
  "skinTone": "clara"
};

export const LANDING_TATTOOS: LandingTattoo[] = [
  {
    "id": "landing:rosa-old-school",
    "name": "Rosa velha escola",
    "assetUrl": "/tattoos/vintage/rosa-old-school.png",
    "faceIndex": 6847,
    "baryU": 0.042518,
    "baryV": 0.651577,
    "baryW": 0.305904,
    "widthCm": 6,
    "heightCm": 8,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:andorinha-friends",
    "name": "Andorinha FRIENDS",
    "assetUrl": "/tattoos/vintage/andorinha-friends.png",
    "faceIndex": 20082,
    "baryU": 0.042518,
    "baryV": 0.305904,
    "baryW": 0.651577,
    "widthCm": 5,
    "heightCm": 6,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:black-tribal-butterfly-tattoo-design",
    "name": "Borboleta tribal",
    "assetUrl": "/tattoos/black-tribal-butterfly-tattoo-design.png",
    "faceIndex": 5746,
    "baryU": 0.472796,
    "baryV": 0.037452,
    "baryW": 0.489752,
    "widthCm": 5,
    "heightCm": 5,
    "rotation": 15,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:floral-star-line-art",
    "name": "Estrela floral",
    "assetUrl": "/tattoos/floral-star-line-art.png",
    "faceIndex": 20038,
    "baryU": 0.348418,
    "baryV": 0.292256,
    "baryW": 0.359325,
    "widthCm": 4,
    "heightCm": 4,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:black-flourish-heart-with-swirling-scrolls",
    "name": "Coração ornamental",
    "assetUrl": "/tattoos/black-flourish-heart-with-swirling-scrolls.png",
    "faceIndex": 15550,
    "baryU": 0.463465,
    "baryV": 0.196964,
    "baryW": 0.339571,
    "widthCm": 5,
    "heightCm": 6,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:abstract-hummingbird-and-flower-line-art",
    "name": "Beija-flor com flor",
    "assetUrl": "/tattoos/abstract-hummingbird-and-flower-line-art.png",
    "faceIndex": 7650,
    "baryU": 0.918049,
    "baryV": 0.015014,
    "baryW": 0.066937,
    "widthCm": 6,
    "heightCm": 8,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:celtic-knotwork-crescent-moon",
    "name": "Lua crescente celta",
    "assetUrl": "/tattoos/celtic-knotwork-crescent-moon.png",
    "faceIndex": 21019,
    "baryU": 0.714178,
    "baryV": 0.233013,
    "baryW": 0.052809,
    "widthCm": 4,
    "heightCm": 5,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:detailed-black-and-white-swallowtail-butterfly",
    "name": "Borboleta rabo-de-andorinha",
    "assetUrl": "/tattoos/detailed-black-and-white-swallowtail-butterfly.png",
    "faceIndex": 21584,
    "baryU": 0.46997,
    "baryV": 0.350373,
    "baryW": 0.179657,
    "widthCm": 10,
    "heightCm": 9,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:rose-illustration",
    "name": "Rosa gravura",
    "assetUrl": "/tattoos/rose-illustration.png",
    "faceIndex": 8275,
    "baryU": 0.704599,
    "baryV": 0.001882,
    "baryW": 0.293519,
    "widthCm": 8,
    "heightCm": 11,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:crescent-moon-wolf",
    "name": "Lobo na lua crescente",
    "assetUrl": "/tattoos/crescent-moon-wolf.png",
    "faceIndex": 8607,
    "baryU": 0.502019,
    "baryV": 0.257035,
    "baryW": 0.240946,
    "widthCm": 5,
    "heightCm": 7,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:navio-vela",
    "name": "Navio à vela",
    "assetUrl": "/tattoos/vintage/navio-vela.png",
    "faceIndex": 22004,
    "baryU": 0.502019,
    "baryV": 0.240946,
    "baryW": 0.257035,
    "widthCm": 6,
    "heightCm": 8,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:japanese-dragon-vector-image",
    "name": "Dragão japonês",
    "assetUrl": "/tattoos/japanese-dragon-vector-image.png",
    "faceIndex": 7396,
    "baryU": 0.644262,
    "baryV": 0.355738,
    "baryW": 0,
    "widthCm": 14,
    "heightCm": 18,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:black-heraldic-eagle-with-spread-wings",
    "name": "Águia heráldica",
    "assetUrl": "/tattoos/black-heraldic-eagle-with-spread-wings.png",
    "faceIndex": 6851,
    "baryU": 0.087027,
    "baryV": 0.447689,
    "baryW": 0.465284,
    "widthCm": 8,
    "heightCm": 8,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:black-and-white-sugar-skull-with-floral-ornaments",
    "name": "Caveira mexicana floral",
    "assetUrl": "/tattoos/black-and-white-sugar-skull-with-floral-ornaments.png",
    "faceIndex": 21648,
    "baryU": 0.018011,
    "baryV": 0.921073,
    "baryW": 0.060916,
    "widthCm": 10,
    "heightCm": 12,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  }
];
