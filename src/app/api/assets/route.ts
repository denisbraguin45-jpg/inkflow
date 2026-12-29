import { NextResponse } from "next/server";
import sharp from "sharp";
import { normalizeAssetImage } from "@/lib/assetImage";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";
import { MAX_UPLOAD_BYTES, planFor } from "@/lib/plans";
import { saveUpload } from "@/lib/storage";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_SVG_BYTES = 1024 * 1024;
const MIN_SIDE = 64;

export async function POST(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const studioId = ctx.studio.id;

  const count = await prisma.tattooAsset.count({ where: { studioId } });
  const plan = planFor(ctx.studio.plan);
  if (count >= plan.assets) {
    return NextResponse.json(
      { error: `Limite do plano ${plan.label}: ${plan.assets} desenhos na biblioteca.` },
      { status: 403 },
    );
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Envio inválido." }, { status: 400 });
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Selecione uma imagem PNG, JPG ou SVG." }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Formato aceito: PNG, JPG ou SVG." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "O arquivo passa de 10 MB." }, { status: 400 });
  }
  if (file.size === 0) return NextResponse.json({ error: "Arquivo vazio." }, { status: 400 });

  const name = String(form.get("name") ?? "").trim().slice(0, 80) || "Desenho sem nome";
  const category = String(form.get("category") ?? "").trim().slice(0, 40) || "Sem categoria";
  let width = Math.max(0, Math.min(10000, Math.round(Number(form.get("width") ?? 0) || 0)));
  let height = Math.max(0, Math.min(10000, Math.round(Number(form.get("height") ?? 0) || 0)));

  const input = new Uint8Array(await file.arrayBuffer());

  // SVG é vetor: rasteriza no servidor em PNG transparente, até 2048 px.
  if (file.type === "image/svg+xml") {
    if (file.size > MAX_SVG_BYTES) {
      return NextResponse.json({ error: "SVG limitado a 1 MB. Exporte em PNG se for maior." }, { status: 400 });
    }
    const text = new TextDecoder().decode(input);
    if (/<!ENTITY|<!DOCTYPE/i.test(text)) {
      return NextResponse.json({ error: "SVG inválido." }, { status: 400 });
    }
    try {
      const png = await sharp(Buffer.from(input), { density: 192 })
        .resize(2048, 2048, { fit: "inside", withoutEnlargement: false })
        .png()
        .toBuffer({ resolveWithObject: true });
      width = png.info.width;
      height = png.info.height;
      if (Math.min(width, height) < MIN_SIDE) {
        return NextResponse.json({ error: "SVG vazio ou pequeno demais." }, { status: 400 });
      }
      const normalized = await normalizeAssetImage(png.data).catch(() => null);
      const svgBytes = normalized?.changed ? normalized.bytes : png.data;
      const fileName = await saveUpload(studioId, new Uint8Array(svgBytes), "png");
      const asset = await prisma.tattooAsset.create({
        data: {
          studioId,
          name,
          category,
          fileName,
          mime: "image/png",
          size: svgBytes.byteLength,
          width,
          height,
        },
      });
      return NextResponse.json({
        ok: true,
        asset: {
          id: asset.id,
          name: asset.name,
          category: asset.category,
          favorite: asset.favorite,
          mime: asset.mime,
          width: asset.width,
          height: asset.height,
        },
      });
    } catch {
      return NextResponse.json({ error: "Não foi possível ler este SVG." }, { status: 400 });
    }
  }

  // Imagens comuns: confere dimensões e, se houver fundo branco conectado à
  // borda, salva como PNG transparente (PNG, JPG ou WebP).
  let storedBytes: Uint8Array = input;
  let storedMime = file.type;
  let storedExt = file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png";
  let normalized: Awaited<ReturnType<typeof normalizeAssetImage>> | null = null;
  try {
    const meta = await sharp(Buffer.from(input)).metadata();
    if ((meta.width ?? 0) < MIN_SIDE || (meta.height ?? 0) < MIN_SIDE) {
      return NextResponse.json({ error: "Imagem muito pequena: use pelo menos 128 px no menor lado." }, { status: 400 });
    }
    normalized = await normalizeAssetImage(input);
    if (!width || !height) {
      width = normalized.width;
      height = normalized.height;
    }
  } catch {
    return NextResponse.json({ error: "Não foi possível ler esta imagem." }, { status: 400 });
  }
  if (normalized?.changed) {
    storedBytes = new Uint8Array(normalized.bytes);
    storedMime = "image/png";
    storedExt = "png";
  }

  const fileName = await saveUpload(studioId, storedBytes, storedExt);
  const asset = await prisma.tattooAsset.create({
    data: {
      studioId,
      name,
      category,
      fileName,
      mime: storedMime,
      size: storedBytes.byteLength,
      width,
      height,
    },
  });
  return NextResponse.json({
    ok: true,
    asset: {
      id: asset.id,
      name: asset.name,
      category: asset.category,
      favorite: asset.favorite,
      mime: asset.mime,
      width: asset.width,
      height: asset.height,
    },
  });
}
