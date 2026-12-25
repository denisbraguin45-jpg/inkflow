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
  const target = await prisma.user.findUnique({
    where: { id },
    include: { memberships: { include: { studio: true } } },
  });
  if (!target) return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");
  const now = new Date();
  const isSelf = target.id === admin.id;
  const isSuper = target.role === "super_admin";
  const demo = isDemoEmail(target.email);

  if (isSuper && !isSelf && action !== "newlink") {
    return NextResponse.json({ error: "Administradores master não podem ser alterados por aqui." }, { status: 403 });
  }
  if (demo && ["suspend", "reject", "delete"].includes(action)) {
    return NextResponse.json({ error: "A conta de demonstração não pode ser suspensa nem excluída." }, { status: 400 });
  }

  if (action === "approve" || action === "reactivate") {
    await prisma.user.update({ where: { id: target.id }, data: { accessStatus: "approved" } });
    let activationUrl: string | null = null;
    let emailed = false;
    if (!target.passwordHash && !demo) {
      const studio = target.memberships[0]?.studio ?? (await ensureUserStudio(target.id, studioNameFromPerson(target.name ?? "", target.email)));
      await prisma.invitation.updateMany({
        where: { email: target.email, acceptedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      const invitation = await createInvitation({
        email: target.email,
        kind: "approval",
        studioName: studio.name,
        organizationId: studio.id,
        createdBy: admin.id,
      });
      activationUrl = invitation.url;
      emailed = invitation.emailed;
    }
    await logAdmin(admin.id, `user.${action}`, target.id, { email: target.email });
    return NextResponse.json({ ok: true, status: "approved", activationUrl, emailed });
  }

  if (action === "reject" || action === "suspend") {
    const status = action === "reject" ? "rejected" : "suspended";
    await prisma.user.update({ where: { id: target.id }, data: { accessStatus: status } });
    if (status === "rejected") {
      await prisma.invitation.updateMany({
        where: { email: target.email, acceptedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
    }
    await logAdmin(admin.id, `user.${action}`, target.id, { email: target.email });
    return NextResponse.json({ ok: true, status });
  }

  if (action === "plan") {
    const planId = String(body?.plan ?? "");
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan || !plan.active) return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
    const studio = target.memberships[0]?.studio;
    if (!studio) return NextResponse.json({ error: "Usuário sem estúdio." }, { status: 400 });

    await prisma.$transaction(async (tx) => {
      await tx.studio.update({ where: { id: studio.id }, data: { plan: planId } });
      const current = await tx.subscription.findFirst({
        where: { organizationId: studio.id },
        orderBy: { createdAt: "desc" },
      });
      if (current) {
        await tx.subscription.update({
          where: { id: current.id },
          data: { planId, status: "active", startsAt: current.startsAt, expiresAt: body?.expiresAt ? new Date(body.expiresAt) : current.expiresAt },
        });
      } else {
        await tx.subscription.create({
          data: {
            organizationId: studio.id,
            planId,
            status: "active",
            startsAt: now,
            expiresAt: body?.expiresAt ? new Date(body.expiresAt) : null,
          },
        });
      }
    });
    await logAdmin(admin.id, "user.plan", target.id, { email: target.email, plan: planId });
    return NextResponse.json({ ok: true, plan: planId, planLabel: plan.name });
  }

  if (action === "newlink") {
    await prisma.invitation.updateMany({
      where: { email: target.email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });
    const studio = target.memberships[0]?.studio ?? null;
    const invitation = await createInvitation({
      email: target.email,
      kind: target.passwordHash ? "invite" : "approval",
      studioName: studio?.name ?? "",
      organizationId: studio?.id ?? null,
      createdBy: admin.id,
    });
    await logAdmin(admin.id, "user.newlink", target.id, { email: target.email });
    return NextResponse.json({ ok: true, activationUrl: invitation.url, emailed: invitation.emailed });
  }

  if (action === "delete") {
    if (isSelf) return NextResponse.json({ error: "Você não pode excluir a própria conta." }, { status: 400 });
    const ownerships = target.memberships.filter((m) => m.role === "owner");
    for (const m of ownerships) {
      const others = await prisma.studioMember.count({ where: { studioId: m.studioId, userId: { not: target.id } } });
      if (others === 0) {
        const assets = await prisma.tattooAsset.findMany({
          where: { studioId: m.studioId },
          select: { fileName: true },
        });
        if (assets.length) {
          await prisma.upload.deleteMany({ where: { fileName: { in: assets.map((a) => a.fileName) } } }).catch(() => undefined);
        }
        await prisma.studio.delete({ where: { id: m.studioId } });
      }
    }
    await prisma.user.delete({ where: { id: target.id } });
    await logAdmin(admin.id, "user.delete", null, { deletedUserId: target.id, email: target.email });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
