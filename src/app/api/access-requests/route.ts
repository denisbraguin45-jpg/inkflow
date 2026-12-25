import { NextResponse } from "next/server";
import { allowAttempt, clientIp, normalizeEmail, validEmail } from "@/lib/access";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const fullName = String(body?.fullName ?? "").trim().slice(0, 100);
  const email = normalizeEmail(body?.email);
  const phone = String(body?.phone ?? "").trim().slice(0, 30);
  const studioName = String(body?.studioName ?? "").trim().slice(0, 100);

  if (fullName.length < 2) return NextResponse.json({ error: "Informe seu nome completo." }, { status: 400 });
  if (!validEmail(email)) return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  if (phone.replace(/\D/g, "").length < 8) {
    return NextResponse.json({ error: "Informe um telefone com DDD." }, { status: 400 });
  }
  if (studioName.length < 2) return NextResponse.json({ error: "Informe o nome do estúdio." }, { status: 400 });

  if (!allowAttempt("access-request-ip", clientIp(req), 5, 60 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Muitos pedidos enviados. Aguarde um pouco e tente de novo." },
      { status: 429 },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.accessStatus === "approved") {
    return NextResponse.json(
      { error: "Este e-mail já tem acesso ao InkFlow. Entre pela tela de login." },
      { status: 409 },
    );
  }

  const pending = await prisma.accessRequest.findFirst({
    where: { email, status: "pending" },
    orderBy: { createdAt: "desc" },
  });
  if (pending) {
    await prisma.accessRequest.update({
      where: { id: pending.id },
      data: { fullName, phone, studioName },
    });
    return NextResponse.json({ ok: true, message: "Sua solicitação já está em análise." });
  }

  await prisma.accessRequest.create({ data: { fullName, email, phone, studioName, status: "pending" } });
  return NextResponse.json({
    ok: true,
    message: "Solicitação enviada. Quando o acesso for aprovado, você receberá um link para criar sua senha.",
  });
}
