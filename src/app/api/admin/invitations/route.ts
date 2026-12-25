import { NextResponse } from "next/server";
import { logAdmin } from "@/lib/admin";
import { normalizeEmail, validEmail } from "@/lib/access";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createInvitation } from "@/lib/invites";

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  const studioName = String(body?.studioName ?? "").trim().slice(0, 100);
  if (!validEmail(email)) return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.accessStatus === "approved") {
    return NextResponse.json(
      { error: "Este e-mail já tem uma conta aprovada. Use “Gerar link de acesso” na aba Usuários." },
      { status: 409 },
    );
  }

  const invitation = await createInvitation({
    email,
    kind: "invite",
    studioName,
    createdBy: admin.id,
  });
  await logAdmin(admin.id, "invite.create", existing?.id ?? null, { email, emailed: invitation.emailed });
  return NextResponse.json({
    ok: true,
    id: invitation.id,
    url: invitation.url,
    emailed: invitation.emailed,
    expiresAt: invitation.expiresAt.toISOString(),
  });
}
