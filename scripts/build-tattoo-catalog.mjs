// Monta o catálogo de modelos prontos do InkFlow a partir dos PNGs em
// public/tattoos. Gera src/lib/starterTattoos.ts e public/tattoos/LICENSE.md.
// Uso: node scripts/build-tattoo-catalog.mjs
import sharp from "sharp";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const pub = path.join(root, "public", "tattoos");

// [slug, nome, categoria, arquivo relativo em public/tattoos]
const FREESVG = [
  ["black-dragon-tattoo", "Dragão blackwork", "Blackwork"],
  ["japanese-dragon-vector-image", "Dragão japonês", "Fine line"],
  ["dragon-tattoo-stencil-art", "Dragão estêncil", "Fine line"],
  ["floral-skull-vector-image", "Caveira colorida floral", "Old school"],
  ["black-and-white-sugar-skull-with-floral-ornaments", "Caveira mexicana floral", "Blackwork"],
  ["sugar-skull-line-art-with-rose-and-flower-eyes", "Caveira açucarada com rosa", "Blackwork"],
  ["black-tribal-butterfly-tattoo-design", "Borboleta tribal", "Blackwork"],
  ["ornate-black-and-white-butterfly-tattoo-design", "Borboleta ornamental", "Blackwork"],
  ["detailed-black-and-white-swallowtail-butterfly", "Borboleta rabo-de-andorinha", "Realismo"],
  ["stylized-rose-2", "Rosa minimalista", "Minimalista"],
  ["rose-illustration", "Rosa gravura", "Fine line"],
  ["abstract-hummingbird-and-flower-line-art", "Beija-flor com flor", "Fine line"],
  ["floral-star-line-art", "Estrela floral", "Fine line"],
  ["black-cobra-snake-with-open-fangs", "Cobra com presas", "Blackwork"],
  ["snakes-head", "Cabeça de serpente", "Blackwork"],
  ["crescent-moon-wolf", "Lobo na lua crescente", "Minimalista"],
  ["roaring-lion-head-black-and-white", "Leão rugindo", "Realismo"],
  ["black-tribal-owl-eyes", "Olhos de coruja tribal", "Blackwork"],
  ["raven-silhouette-vector-image", "Corvo em voo", "Minimalista"],
  ["ouroboros-pseudo-tribal", "Ouroboros tribal", "Blackwork"],
  ["black-trinity-celtic-knot-triquetra", "Nó celta tríplice", "Minimalista"],
  ["celtic-knotwork-crescent-moon", "Lua crescente celta", "Fine line"],
  ["black-scorpion-stencil-silhouette", "Escorpião", "Blackwork"],
  ["abstract-lotus-flower-with-swirls-45", "Lótus com arabescos", "Fine line"],
  ["black-heraldic-eagle-with-spread-wings", "Águia heráldica", "Blackwork"],
  ["stylized-horse-head-silhouette-with-flowing-mane", "Cavalo com crina", "Fine line"],
  ["black-flourish-heart-with-swirling-scrolls", "Coração ornamental", "Fine line"],
  ["black-sun-silhouette-with-wavy-rays", "Sol com raios ondulados", "Blackwork"],
  ["phoenix-made-of-black-circles-line-art", "Fênix em círculos", "Fine line"],
  ["floral-flourish-motif", "Arabesco floral", "Minimalista"],
  ["heart-banner1", "Coração com faixa", "Old school"],
  ["kitten-tattoo", "Gato line art", "Fine line"],
].map(([slug, name, category]) => ({ slug, name, category, file: `${slug}.png` }));

const VINTAGE = [
  ["borboleta-vermelha", "Borboleta velha escola"],
  ["rosa-old-school", "Rosa velha escola"],
  ["andorinha-friends", "Andorinha FRIENDS"],
  ["cruz-pai", "Cruz FATHER"],
  ["navio-vela", "Navio à vela"],
  ["ancora-usn", "Âncora U.S.N."],
  ["aguia-ancora", "Águia com âncora"],
  ["coracao-escudo", "Coração com escudo"],
  ["rosto-glamour", "Rosto glamour"],
  ["cavalo-old-school", "Cavalo velha escola"],
  ["aguia-uniao", "Águia UNIÃO"],
].map(([slug, name]) => ({ slug, name, category: "Old school", file: `vintage/${slug}.png` }));

const entries = [];
for (const def of [...FREESVG, ...VINTAGE]) {
  const full = path.join(pub, def.file);
  if (!existsSync(full)) {
    console.error("faltando:", def.file);
    process.exitCode = 1;
    continue;
  }
  const meta = await sharp(full).metadata();
  entries.push({
    id: `starter:${def.slug}`,
    slug: def.slug,
    name: def.name,
    category: def.category,
    file: def.file,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
  });
}

const ts = `// Catálogo de modelos prontos do InkFlow (gerado por scripts/build-tattoo-catalog.mjs).
// Todas as artes são de domínio público (CC0 1.0); veja public/tattoos/LICENSE.md.

export interface StarterTattoo {
  /** Identificador usado no editor antes de o modelo virar um desenho do estúdio. */
  id: string;
  slug: string;
  name: string;
  category: string;
  /** Caminho relativo dentro de public/tattoos. */
  file: string;
  width: number;
  height: number;
}

export const STARTER_TATTOOS: StarterTattoo[] = ${JSON.stringify(entries, null, 2)};

export function starterByAssetId(assetId: string): StarterTattoo | undefined {
  if (!assetId.startsWith("starter:")) return undefined;
  const slug = assetId.slice("starter:".length);
  return STARTER_TATTOOS.find((t) => t.slug === slug);
}
`;
writeFileSync(path.join(root, "src", "lib", "starterTattoos.ts"), ts);

const rawFree = existsSync(path.join(pub, "raw.json")) ? JSON.parse(readFileSync(path.join(pub, "raw.json"), "utf8")) : [];
const rawVintage = existsSync(path.join(pub, "vintage", "raw-smithsonian.json"))
  ? JSON.parse(readFileSync(path.join(pub, "vintage", "raw-smithsonian.json"), "utf8"))
  : [];
const freeBySlug = new Map(rawFree.map((r) => [r.slug, r]));
const vintageById = new Map(rawVintage.map((r) => [r.id, r]));

const freeRows = FREESVG.map((d) => {
  const r = freeBySlug.get(d.slug);
  return `- **${d.name}** (\`${d.file}\`) — "${r?.sourceTitle ?? d.slug}", ${r?.credit ?? "OpenClipart / FreeSVG.org"}, CC0 1.0. Fonte: ${r?.source ?? `https://freesvg.org/${d.slug}`}`;
}).join("\n");
const vintageRows = VINTAGE.map((d) => {
  const r = vintageById.get(d.slug);
  const sheet = r?.sheet ?? "SAAM-1998.84.50?";
  return `- **${d.name}** (\`${d.file}\`) — recorte de "Tattoo Flash" (século XX, artista não identificado), Smithsonian American Art Museum, doação de Herbert Waide Hemphill, Jr., ${sheet}, CC0 1.0. Fonte: https://www.si.edu/object/tattoo-flash:${sheet.toLowerCase().replace("saam-", "saam_")}`;
}).join("\n");

const license = `# Modelos de tatuagem — licença e origem

Os desenhos em \`public/tattoos\` são modelos prontos da biblioteca inicial do InkFlow.
Todas as obras estão em **domínio público (CC0 1.0 Universal)** — uso pessoal e comercial
livre, sem obrigação de atribuição — e foram obtidas de fontes abertas:

- Licença CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/

## FreeSVG.org (OpenClipart) — 32 desenhos

Obtidos por \`scripts/fetch-tattoos.mjs\` (PNG transparente, 660 px, com padding de 5%).
Reexecutar o script baixa as versões atuais direto da fonte.

${freeRows}

## Smithsonian American Art Museum — 11 recortes "Tattoo Flash" (velha escola)

Folhas originais: \`SAAM-1998.84.50A\` a \`SAAM-1998.84.50F\` (pena e tinta colorida sobre
papelão). Recortes feitos por \`scripts/extract-smithsonian.mjs\`, com remoção do papel.
As folhas originais estão em: https://www.si.edu/object/tattoo-flash:saam_1998.84.50a

${vintageRows}
`;
writeFileSync(path.join(pub, "LICENSE.md"), license);
console.log(`Catálogo: ${entries.length} modelos.`);
