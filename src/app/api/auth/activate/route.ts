import { NextResponse } from "next/server";
import {
  allowAttempt,
  clientIp,
  hashPassword,
  hashToken,
  passwordProblem,
} from "@/lib/access";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { ensureUserStudio, studioNameFromPerson } from "@/lib/provision";

const INVALID = "Este link é inválido ou expirou. Peça um novo link de acesso.";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const token = String(body?.token ?? "");
  const password = String(body?.password ?? "");
  const name = String(body?.name ?? "").trim().slice(0, 100);
  const phone = String(body?.phone ?? "").trim().slice(0, 30);
  const studioName = String(body?.studioName ?? "").trim().slice(0, 100);

  if (!token) return NextResponse.json({ error: INVALID }, { status: 400 });
  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  if (!allowAttempt("activate", clientIp(req), 10, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." },
      { status: 429 },
    );
  }

  const invitation = await prisma.invitation.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!invitation || invitation.revokedAt || invitation.acceptedAt || invitation.expiresAt <= new Date()) {
    return NextResponse.json({ error: INVALID }, { status: 400 });
  }

  const email = invitation.email.trim().toLowerCase();
  if (isDemoEmail(email)) {
    return NextResponse.json({ error: "Esta conta é de demonstração." }, { status: 403 });
  }

  let user = await prisma.user.findUnique({ where: { email } });
  const now = new Date();
  if (!user) {
    if (name.length < 2) return NextResponse.json({ error: "Informe seu nome completo." }, { status: 400 });
    user = await prisma.user.create({
      data: {
        email,
        name,
        phone,
        passwordHash: hashPassword(password),
        accessStatus: "approved",
        role: "user",
        emailVerifiedAt: now,
      },
    });
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: user.name || name || null,
        phone: user.phone || phone,
        passwordHash: hashPassword(password),
        accessStatus: "approved",
        emailVerifiedAt: user.emailVerifiedAt ?? now,
      },
    });
  }

  const org = invitation.organizationId
    ? await prisma.studio.findUnique({ where: { id: invitation.organizationId } })
    : null;
  const existingMembership = await prisma.studioMember.findFirst({ where: { userId: user.id } });
  if (!existingMembership && org) {
    await prisma.studioMember.create({ data: { studioId: org.id, userId: user.id, role: "owner" } });
    await prisma.subscription.create({
      data: { organizationId: org.id, planId: org.plan, status: "active", startsAt: now },
    });
  } else {
    await ensureUserStudio(
      user.id,
      invitation.studioName || studioName || studioNameFromPerson(user.name ?? "", email),
    );
  }

  await prisma.$transaction([
    prisma.invitation.update({ where: { id: invitation.id }, data: { acceptedAt: now } }),
    prisma.invitation.updateMany({
      where: { email, id: { not: invitation.id }, acceptedAt: null, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);

  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true, redirect: user.role === "super_admin" ? "/admin" : "/app" });
}
