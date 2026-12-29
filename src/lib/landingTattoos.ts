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
    "faceIndex": 2181,
    "baryU": 0.126985,
    "baryV": 0.778783,
    "baryW": 0.094231,
    "widthCm": 6.5,
    "heightCm": 8.5,
    "rotation": -33,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:andorinha-friends",
    "name": "Andorinha FRIENDS",
    "assetUrl": "/tattoos/vintage/andorinha-friends.png",
    "faceIndex": 20434,
    "baryU": 0.356358,
    "baryV": 0.002329,
    "baryW": 0.641313,
    "widthCm": 5.5,
    "heightCm": 6.5,
    "rotation": 33,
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
    "widthCm": 5.5,
    "heightCm": 5.5,
    "rotation": -25,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:floral-star-line-art",
    "name": "Estrela floral",
    "assetUrl": "/tattoos/floral-star-line-art.png",
    "faceIndex": 15427,
    "baryU": 0.235853,
    "baryV": 0.409987,
    "baryW": 0.35416,
    "widthCm": 4.5,
    "heightCm": 4.5,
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
    "faceIndex": 16375,
    "baryU": 0.742887,
    "baryV": 0.203828,
    "baryW": 0.053285,
    "widthCm": 6.5,
    "heightCm": 7.5,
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
    "faceIndex": 7766,
    "baryU": 0.144684,
    "baryV": 0.20963,
    "baryW": 0.645687,
    "widthCm": 7,
    "heightCm": 9,
    "rotation": 12,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": true
  },
  {
    "id": "landing:celtic-knotwork-crescent-moon",
    "name": "Lua crescente celta",
    "assetUrl": "/tattoos/celtic-knotwork-crescent-moon.png",
    "faceIndex": 21352,
    "baryU": 0.566889,
    "baryV": 0.30854,
    "baryW": 0.124571,
    "widthCm": 5,
    "heightCm": 6,
    "rotation": -10,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  },
  {
    "id": "landing:detailed-black-and-white-swallowtail-butterfly",
    "name": "Borboleta rabo-de-andorinha",
    "assetUrl": "/tattoos/detailed-black-and-white-swallowtail-butterfly.png",
    "faceIndex": 21585,
    "baryU": 0.678432,
    "baryV": 0.209737,
    "baryW": 0.111831,
    "widthCm": 11,
    "heightCm": 10,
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
    "faceIndex": 8274,
    "baryU": 0.62506,
    "baryV": 0.20044,
    "baryW": 0.174501,
    "widthCm": 9,
    "heightCm": 12,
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
    "faceIndex": 8643,
    "baryU": 0.473192,
    "baryV": 0.179033,
    "baryW": 0.347775,
    "widthCm": 6,
    "heightCm": 8,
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
    "faceIndex": 25666,
    "baryU": 0.56782,
    "baryV": 0.4155,
    "baryW": 0.01668,
    "widthCm": 7,
    "heightCm": 9,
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
    "faceIndex": 7420,
    "baryU": 0.843793,
    "baryV": 0.156207,
    "baryW": 0,
    "widthCm": 16,
    "heightCm": 20,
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
    "faceIndex": 7107,
    "baryU": 0.440512,
    "baryV": 0.308198,
    "baryW": 0.25129,
    "widthCm": 9,
    "heightCm": 9,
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
    "faceIndex": 26606,
    "baryU": 0.649026,
    "baryV": 0.038422,
    "baryW": 0.312552,
    "widthCm": 11,
    "heightCm": 13,
    "rotation": 0,
    "tilt": 0,
    "opacity": 1,
    "visible": true,
    "featured": false
  }
];
