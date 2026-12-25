import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "../src/generated/prisma";
import { resolveAnchorByRay } from "../src/lib/bodyAnchor";
import { parseBodyBin } from "../src/lib/bodyMorph";
import { normalizeBody } from "../src/lib/bodyParams";
import { saveUpload } from "../src/lib/storage";
import { buildQuoteSnapshot, priceQuote, normalizeQuoteFields } from "../src/lib/snapshotServer";
import { DEFAULT_PRICE_SETTINGS } from "../src/lib/pricing";
import { DEMO_VALID_UNTIL } from "../src/lib/demo";

const prisma = new PrismaClient();
const DEMO_EMAIL = "demo@inkflow.app";

function loadBodyData() {
  const raw = readFileSync(path.join(process.cwd(), "public", "models", "body.bin"));
  return parseBodyBin(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
}

function flowerSvg(): string {
  const petals = Array.from({ length: 8 })
    .map((_, i) => `<path d="M200 150 C172 120 174 66 200 34 C226 66 228 120 200 150 Z" transform="rotate(${i * 45} 200 150)"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<g fill="none" stroke="#15120f" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">
${petals}
<circle cx="200" cy="150" r="12"/>
<path d="M200 172 C204 230 196 300 200 366"/>
<path d="M200 270 C160 240 130 250 118 282 C150 296 182 292 200 270 Z"/>
<path d="M200 308 C236 284 268 290 284 320 C252 336 220 331 200 308 Z"/>
<path d="M196 214 C176 200 160 204 150 222 C168 230 184 226 196 214 Z"/>
</g></svg>`;
}

function starSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<g fill="none" stroke="#15120f" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
<path d="M200 34 L228 172 L366 200 L228 228 L200 366 L172 228 L34 200 L172 172 Z"/>
<circle cx="200" cy="200" r="15"/>
<path d="M286 82 l6 18 18 6 -18 6 -6 18 -6 -18 -18 -6 18 -6 Z" stroke-width="5"/>
<path d="M108 286 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4 Z" stroke-width="4"/>
</g></svg>`;
}

function cobraSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
<g fill="none" stroke="#15120f" stroke-width="15" stroke-linecap="round" stroke-linejoin="round">
<path d="M140 350 C110 334 112 296 146 280 C184 262 242 282 274 252 C300 228 294 188 260 176 C228 164 200 184 206 210 C178 200 168 168 190 144 C218 114 274 120 298 154 C328 198 304 254 256 282 C212 306 170 298 150 316"/>
<path d="M282 138 C300 112 342 118 352 146 C360 170 342 190 316 186 C322 170 316 156 298 150"/>
<path d="M318 140 L332 136" stroke-width="10"/>
<path d="M338 154 l12 6" stroke-width="10"/>
<path d="M96 340 C84 320 84 296 96 278" stroke-width="8"/>
</g></svg>`;
}

type SeedAsset = { key: string; name: string; category: string; favorite: boolean; svg: string };

async function main() {
  const existingUser = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    include: { memberships: true },
  });
  for (const m of existingUser?.memberships ?? []) {
    await prisma.studio.delete({ where: { id: m.studioId } }).catch(() => undefined);
  }
  await prisma.upload.deleteMany({}).catch(() => undefined);
  const user = existingUser
    ? await prisma.user.update({
        where: { email: DEMO_EMAIL },
        data: { accessStatus: "approved", role: "user", emailVerifiedAt: existingUser.emailVerifiedAt ?? new Date() },
      })
    : await prisma.user.create({
        data: {
          email: DEMO_EMAIL,
          name: "Tatuador Demo",
          accessStatus: "approved",
          role: "user",
          emailVerifiedAt: new Date(),
        },
      });

  const priceSettings = {
    hourlyRate: DEFAULT_PRICE_SETTINGS.hourlyRate,
    minPrice: DEFAULT_PRICE_SETTINGS.minPrice,
    complexityJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.complexity),
    styleJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.styles),
    regionJson: JSON.stringify(DEFAULT_PRICE_SETTINGS.regions),
  };

  const studio = await prisma.studio.create({
    data: {
      name: "Tinta & Traço Studio",
      whatsapp: "5511999990000",
      plan: "founder",
      priceSettings: { create: priceSettings },
    },
  });
  await prisma.studioMember.create({ data: { studioId: studio.id, userId: user.id, role: "owner" } });

  const assetDefs: SeedAsset[] = [
    { key: "flor", name: "Flor fine line", category: "Fine line", favorite: true, svg: flowerSvg() },
    { key: "estrela", name: "Estrela minimalista", category: "Minimalista", favorite: false, svg: starSvg() },
    { key: "cobra", name: "Cobra blackwork", category: "Blackwork", favorite: true, svg: cobraSvg() },
  ];
  const assets: Record<string, { id: string; name: string; mime: string; fileName: string; width: number; height: number }> = {};
  for (const def of assetDefs) {
    const fileName = await saveUpload(studio.id, Buffer.from(def.svg, "utf8"), "svg");
    const row = await prisma.tattooAsset.create({
      data: {
        studioId: studio.id,
        name: def.name,
        category: def.category,
        favorite: def.favorite,
        fileName,
        mime: "image/svg+xml",
        size: Buffer.byteLength(def.svg, "utf8"),
        width: 400,
        height: 400,
      },
    });
    assets[def.key] = row;
  }

  const mariana = await prisma.client.create({
    data: {
      studioId: studio.id,
      name: "Mariana Alves",
      whatsapp: "5511988887777",
      notes: "Primeira tatuagem. Prefere traço fino e tons discretos.",
    },
  });
  const rafael = await prisma.client.create({
    data: {
      studioId: studio.id,
      name: "Rafael Costa",
      whatsapp: "5511977776666",
      notes: "Fechando projeto de costas. Prefere sessões de 4 horas.",
    },
  });

  const flor = assets.flor;
  const estrela = assets.estrela;

  // Âncoras calculadas por raycast na malha com morphs (antebraço e ombro direitos)
  const bodyData = loadBodyData();
  const demoBody = normalizeBody({
    gender: "female",
    preset: "atletico",
    mass: 0.35,
    muscle: 0.8,
    heightCm: 166,
    skinTone: "porcelana",
  });
  const flowerAnchor = resolveAnchorByRay(bodyData, demoBody, [-0.51, 1.28, 2], [0, 0, -1]);
  const starAnchor = resolveAnchorByRay(bodyData, demoBody, [-0.16, 1.36, 2], [0, 0, -1]);

  const project = await prisma.project.create({
    data: {
      studioId: studio.id,
      clientId: mariana.id,
      name: "Flor fine line — antebraço direito",
      bodyGender: demoBody.gender,
      bodyPreset: demoBody.preset,
      bodyMass: demoBody.mass,
      bodyMuscle: demoBody.muscle,
      heightCm: demoBody.heightCm,
      skinTone: demoBody.skinTone,
      tattoos: {
        create: [
          {
            id: "demo-tattoo-flor",
            assetId: flor.id,
            assetName: flor.name,
            sortOrder: 1,
            faceIndex: flowerAnchor.faceIndex,
            baryU: flowerAnchor.u,
            baryV: flowerAnchor.v,
            baryW: flowerAnchor.w,
            widthCm: 8,
            heightCm: 12,
            rotation: 0,
            tilt: 0,
            opacity: 1,
            visible: true,
          },
          {
            id: "demo-tattoo-estrela",
            assetId: estrela.id,
            assetName: estrela.name,
            sortOrder: 2,
            faceIndex: starAnchor.faceIndex,
            baryU: starAnchor.u,
            baryV: starAnchor.v,
            baryW: starAnchor.w,
            widthCm: 6,
            heightCm: 6,
            rotation: 0,
            tilt: 0,
            opacity: 1,
            visible: true,
          },
        ],
      },
    },
    include: { tattoos: { include: { asset: true } } },
  });

  await prisma.project.create({
    data: {
      studioId: studio.id,
      clientId: rafael.id,
      name: "Cobra blackwork — costas",
      bodyGender: "male",
      bodyPreset: "plus",
      bodyMass: 0.9,
      bodyMuscle: 0.3,
      heightCm: 180,
      skinTone: "morena",
    },
  });

  const fields = normalizeQuoteFields({
    region: "Antebraços",
    dimensions: "8 × 12 cm (flor no antebraço) + 6 cm (estrela no ombro)",
    style: "Fine line",
    complexity: "media",
    hours: 3,
    sessions: 2,
    notes:
      "Flor fine line no antebraço direito e estrela minimalista no ombro direito. Valor inclui o desenho e as duas sessões. Sinal de 30% para reservar o horário.",
    validUntil: DEMO_VALID_UNTIL,
    finalPrice: null,
  });
  const priced = priceQuote(DEFAULT_PRICE_SETTINGS, fields);
  const snapshot = await buildQuoteSnapshot({
    studio: { name: studio.name, whatsapp: studio.whatsapp },
    clientName: mariana.name,
    project,
    quote: {
      region: fields.region,
      dimensions: fields.dimensions,
      style: fields.style,
      complexity: fields.complexity,
      hours: fields.hours,
      sessions: fields.sessions,
      notes: fields.notes,
      validUntil: fields.validUntil,
      price: priced.finalPrice,
      hourlyRate: DEFAULT_PRICE_SETTINGS.hourlyRate,
    },
  });

  await prisma.quote.create({
    data: {
      studioId: studio.id,
      projectId: project.id,
      clientId: mariana.id,
      token: "demo",
      status: "SENT",
      region: fields.region,
      dimensions: fields.dimensions,
      style: fields.style,
      complexity: fields.complexity,
      hours: fields.hours,
      sessions: fields.sessions,
      hourlyRate: DEFAULT_PRICE_SETTINGS.hourlyRate,
      minPrice: DEFAULT_PRICE_SETTINGS.minPrice,
      complexityFactor: priced.factors.complexityFactor,
      styleFactor: priced.factors.styleFactor,
      regionFactor: priced.factors.regionFactor,
      computedPrice: priced.computedPrice,
      finalPrice: priced.finalPrice,
      notes: fields.notes,
      validUntil: fields.validUntil,
      sentAt: new Date(),
      snapshotJson: JSON.stringify(snapshot),
    },
  });

  console.log("Seed INKFLOW concluído.");
  console.log(`Login demo: use o botão “Entrar no estúdio de demonstração” na tela de login (${DEMO_EMAIL}).`);
  console.log("Link público de demonstração: /q/demo");
  console.log(`Preço demo: R$ ${priced.finalPrice}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
