import { NextResponse } from "next/server";
import { logAdmin } from "@/lib/admin";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { createInvitation } from "@/lib/invites";
import { ensureUserStudio, studioNameFromPerson } from "@/lib/provision";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });

  const { id } = await params;
  const request = await prisma.accessRequest.findUnique({ where: { id } });
  if (!request) return NextResponse.json({ error: "Solicitação não encontrada." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");
  const now = new Date();
  const email = request.email.trim().toLowerCase();

  if (action === "note") {
    const notes = String(body?.notes ?? "").trim().slice(0, 2000);
    await prisma.accessRequest.update({ where: { id: request.id }, data: { notes } });
    await logAdmin(admin.id, "request.note", null, { requestId: request.id, email });
    return NextResponse.json({ ok: true, notes });
  }

  if (action === "reject") {
    if (request.status === "rejected") return NextResponse.json({ ok: true, status: "rejected" });
    await prisma.accessRequest.update({
      where: { id: request.id },
      data: { status: "rejected", reviewedBy: admin.id, reviewedAt: now },
    });
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.accessStatus !== "approved" && !isDemoEmail(email)) {
      await prisma.user.update({ where: { id: user.id }, data: { accessStatus: "rejected" } });
    }
    await prisma.invitation.updateMany({
      where: { email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });
    await logAdmin(admin.id, "request.reject", user?.id ?? null, { requestId: request.id, email });
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  if (action === "approve") {
    if (isDemoEmail(email)) {
      return NextResponse.json({ error: "Este e-mail pertence à conta de demonstração." }, { status: 400 });
    }
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: request.fullName,
          phone: request.phone,
          accessStatus: "approved",
          role: "user",
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: user.name || request.fullName,
          phone: user.phone || request.phone,
          accessStatus: "approved",
        },
      });
    }
    const studio = await ensureUserStudio(
      user.id,
      request.studioName || studioNameFromPerson(request.fullName, email),
    );
    await prisma.accessRequest.update({
      where: { id: request.id },
      data: { status: "approved", reviewedBy: admin.id, reviewedAt: now },
    });

    let activationUrl: string | null = null;
    let emailed = false;
    if (!user.passwordHash) {
      await prisma.invitation.updateMany({
        where: { email, acceptedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      const invitation = await createInvitation({
        email,
        kind: "approval",
        studioName: studio.name,
        organizationId: studio.id,
        createdBy: admin.id,
      });
      activationUrl = invitation.url;
      emailed = invitation.emailed;
    }
    await logAdmin(admin.id, "request.approve", user.id, { requestId: request.id, email });
    return NextResponse.json({
      ok: true,
      status: "approved",
      activationUrl,
      emailed,
      hasPassword: Boolean(user.passwordHash),
    });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
