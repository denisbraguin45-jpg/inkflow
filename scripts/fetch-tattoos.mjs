// Baixa desenhos de tatuagem em domínio público (CC0) do FreeSVG.org e
// grava PNGs transparentes 600 px em public/tattoos, com metadados de licença.
// Uso: node scripts/fetch-tattoos.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SLUGS = [
  "black-dragon-tattoo",
  "japanese-dragon-vector-image",
  "dragon-tattoo-stencil-art",
  "floral-skull-vector-image",
  "black-and-white-sugar-skull-with-floral-ornaments",
  "sugar-skull-line-art-with-rose-and-flower-eyes",
  "black-tribal-butterfly-tattoo-design",
  "ornate-black-and-white-butterfly-tattoo-design",
  "detailed-black-and-white-swallowtail-butterfly",
  "stylized-rose-2",
  "rose-illustration",
  "abstract-hummingbird-and-flower-line-art",
  "floral-star-line-art",
  "black-cobra-snake-with-open-fangs",
  "snakes-head",
  "crescent-moon-wolf",
  "roaring-lion-head-black-and-white",
  "black-tribal-owl-eyes",
  "raven-silhouette-vector-image",
  "ouroboros-pseudo-tribal",
  "black-trinity-celtic-knot-triquetra",
  "celtic-knotwork-crescent-moon",
  "black-scorpion-stencil-silhouette",
  "abstract-lotus-flower-with-swirls-45",
  "black-heraldic-eagle-with-spread-wings",
  "stylized-horse-head-silhouette-with-flowing-mane",
  "black-flourish-heart-with-swirling-scrolls",
  "black-sun-silhouette-with-wavy-rays",
  "phoenix-made-of-black-circles-line-art",
  "floral-flourish-motif",
  "heart-banner1",
  "kitten-tattoo",
];

const outDir = path.join(process.cwd(), "public", "tattoos");
mkdirSync(outDir, { recursive: true });

const meta = [];
for (const slug of SLUGS) {
  try {
    const pageRes = await fetch(`https://freesvg.org/${slug}`, {
      headers: { "User-Agent": "Mozilla/5.0 (inkflow asset fetch)" },
    });
    if (!pageRes.ok) throw new Error(`página ${pageRes.status}`);
    const html = await pageRes.text();
    const ldMatch = html.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema\.org","@type":"ImageObject"[\s\S]*?)<\/script>/);
    if (!ldMatch) throw new Error("JSON-LD não encontrado");
    const ld = JSON.parse(ldMatch[1]);
    if (!/creativecommons\.org\/publicdomain\/zero/.test(String(ld.license))) throw new Error(`licença inesperada: ${ld.license}`);
    const imgRes = await fetch(ld.contentUrl, { headers: { "User-Agent": "Mozilla/5.0 (inkflow asset fetch)" } });
    if (!imgRes.ok) throw new Error(`imagem ${imgRes.status}`);
    const buf = Buffer.from(await imgRes.arrayBuffer());
    // Padding transparente de 5% para o decalque não encostar na borda da textura.
    const base = sharp(buf, { density: 96 });
    const meta0 = await base.metadata();
    const w = meta0.width ?? 600;
    const h = meta0.height ?? 600;
    const pad = Math.round(Math.max(w, h) * 0.05);
    const out = await sharp(buf)
      .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    const file = `${slug}.png`;
    writeFileSync(path.join(outDir, file), out);
    const fin = await sharp(out).metadata();
    meta.push({
      slug,
      file,
      source: ld.mainEntityOfPage?.["@id"] ?? `https://freesvg.org/${slug}`,
      sourceTitle: ld.name ?? slug,
      description: ld.description ?? "",
      license: "CC0 1.0",
      credit: ld.creditText ?? "OpenClipart / FreeSVG.org",
      width: fin.width,
      height: fin.height,
    });
    console.log("ok", slug, fin.width, fin.height, out.length);
  } catch (err) {
    console.error("falhou", slug, err.message);
  }
}
writeFileSync(path.join(outDir, "raw.json"), JSON.stringify(meta, null, 2));
console.log(`Concluído: ${meta.length}/${SLUGS.length}`);
