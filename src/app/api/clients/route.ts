import { NextResponse } from "next/server";
import { getStudioContext } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_READONLY_MESSAGE, isDemoEmail } from "@/lib/demo";

export async function POST(req: Request) {
  const ctx = await getStudioContext();
  if (!ctx) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (isDemoEmail(ctx.user.email)) {
    return NextResponse.json({ error: DEMO_READONLY_MESSAGE }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 100);
  if (!name) return NextResponse.json({ error: "Informe o nome do cliente." }, { status: 400 });
  const whatsapp = String(body?.whatsapp ?? "").trim().slice(0, 30);
  const notes = String(body?.notes ?? "").trim().slice(0, 1000);
  const client = await prisma.client.create({
    data: { studioId: ctx.studio.id, name, whatsapp, notes },
  });
  return NextResponse.json({ ok: true, client: { id: client.id, name: client.name, whatsapp: client.whatsapp, notes: client.notes } });
}
