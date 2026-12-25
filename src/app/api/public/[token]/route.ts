import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isDemoQuoteToken } from "@/lib/demo";

type Ctx = { params: Promise<{ token: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const { token } = await params;
  const quote = await prisma.quote.findUnique({ where: { token } });
  if (!quote || quote.status === "REVOKED" || !quote.snapshotJson) {
    return NextResponse.json({ error: "Este link não está mais disponível." }, { status: 404 });
  }
  if (isDemoQuoteToken(token)) {
    return NextResponse.json(
      { error: "Esta é uma proposta de demonstração: aprovar ou pedir alteração não envia nada." },
      { status: 403 },
    );
  }
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action ?? "");

  if (action === "approve") {
    const updated = await prisma.quote.update({
      where: { id: quote.id },
      data: { status: "APPROVED", decidedAt: new Date(), changeMessage: null },
    });
    return NextResponse.json({ ok: true, status: updated.status });
  }

  if (action === "request_change") {
    const message = String(body?.message ?? "").trim().slice(0, 1500);
    if (!message) {
      return NextResponse.json({ error: "Escreva o que você quer alterar." }, { status: 400 });
    }
    const updated = await prisma.quote.update({
      where: { id: quote.id },
      data: { status: "CHANGE_REQUESTED", decidedAt: new Date(), changeMessage: message },
    });
    return NextResponse.json({ ok: true, status: updated.status, message });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
