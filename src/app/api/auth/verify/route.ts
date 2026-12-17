import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionCookie } from "@/lib/auth";
import { ensurePriceSettings } from "@/lib/studio";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email ?? "").trim().toLowerCase();
  const code = String(body?.code ?? "").trim();
  if (!email || !code) {
    return NextResponse.json({ error: "Informe o e-mail e o código." }, { status: 400 });
  }
  const record = await prisma.otpCode.findFirst({
    where: { email, code, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) {
    return NextResponse.json({ error: "Código inválido ou expirado." }, { status: 400 });
  }
  await prisma.otpCode.update({ where: { id: record.id }, data: { usedAt: new Date() } });

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({ data: { email } });
  }
  let membership = await prisma.studioMember.findFirst({ where: { userId: user.id } });
  if (!membership) {
    const base = email.split("@")[0].replace(/[._-]+/g, " ").trim();
    const studioName = `Estúdio ${base ? base.charAt(0).toUpperCase() + base.slice(1) : "INKFLOW"}`;
    const studio = await prisma.studio.create({ data: { name: studioName, plan: "founder" } });
    await ensurePriceSettings(studio.id);
    membership = await prisma.studioMember.create({
      data: { studioId: studio.id, userId: user.id, role: "owner" },
    });
  }
  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true });
}
