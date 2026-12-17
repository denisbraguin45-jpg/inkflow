import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.otpCode.updateMany({ where: { email, usedAt: null }, data: { usedAt: new Date() } });
  await prisma.otpCode.create({
    data: { email, code, expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
  });
  // Sem provedor de e-mail no beta local: o código aparece no log do servidor e na tela
  // quando INKFLOW_SHOW_DEV_CODE=1 (ou em desenvolvimento). Em produção real: desligue a flag
  // e conecte Supabase Auth (magic link/OTP) ou um provedor de e-mail.
  console.log(`[INKFLOW] Código de acesso para ${email}: ${code}`);
  const showCode = process.env.NODE_ENV !== "production" || process.env.INKFLOW_SHOW_DEV_CODE === "1";
  const devCode = showCode ? code : undefined;
  return NextResponse.json({ ok: true, devCode });
}
