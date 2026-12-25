import { NextResponse } from "next/server";
import {
  allowAttempt,
  clientIp,
  hashPassword,
  hashToken,
  passwordProblem,
} from "@/lib/access";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body?.token ?? "");
  const password = String(body?.password ?? "");
  if (!token) return NextResponse.json({ error: "Link inválido." }, { status: 400 });

  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  if (!allowAttempt("reset", clientIp(req), 10, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." },
      { status: 429 },
    );
  }

  const record = await prisma.passwordReset.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date()) {
    return NextResponse.json(
      { error: "Este link é inválido ou expirou. Peça um novo link de recuperação." },
      { status: 400 },
    );
  }
  if (isDemoEmail(record.user.email)) {
    return NextResponse.json({ error: "Esta conta é de demonstração." }, { status: 403 });
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: hashPassword(password), emailVerifiedAt: record.user.emailVerifiedAt ?? now },
    }),
    prisma.passwordReset.update({ where: { id: record.id }, data: { usedAt: now } }),
    prisma.passwordReset.deleteMany({ where: { userId: record.userId, usedAt: null, id: { not: record.id } } }),
  ]);

  return NextResponse.json({ ok: true });
}
