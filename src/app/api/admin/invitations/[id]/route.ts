import { NextResponse } from "next/server";
import { logAdmin } from "@/lib/admin";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });

  const { id } = await params;
  const invitation = await prisma.invitation.findUnique({ where: { id } });
  if (!invitation) return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
  if (invitation.acceptedAt) {
    return NextResponse.json({ error: "Este convite já foi utilizado." }, { status: 400 });
  }
  if (!invitation.revokedAt) {
    await prisma.invitation.update({ where: { id }, data: { revokedAt: new Date() } });
    await logAdmin(admin.id, "invite.revoke", null, { invitationId: id, email: invitation.email });
  }
  return NextResponse.json({ ok: true });
}
