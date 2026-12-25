import { NextResponse } from "next/server";
import { allowAttempt, clientIp, normalizeEmail, validEmail, verifyPassword } from "@/lib/access";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  const password = String(body?.password ?? "");
  if (!validEmail(email) || !password) {
    return NextResponse.json({ error: "Informe e-mail e senha." }, { status: 400 });
  }

  // Limite de tentativas por e-mail e IP (janela de 10 minutos).
  const key = `${email}|${clientIp(req)}`;
  if (!allowAttempt("login", key, 8, 10 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Muitas tentativas de entrar. Aguarde alguns minutos e tente de novo." },
      { status: 429 },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "E-mail ou senha incorretos." }, { status: 401 });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await setSessionCookie(user.id);

  const isAdmin = user.role === "super_admin" && user.accessStatus === "approved";
  return NextResponse.json({ ok: true, redirect: isAdmin ? "/admin" : "/app" });
}
