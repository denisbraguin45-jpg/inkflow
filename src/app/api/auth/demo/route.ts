import { NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { DEMO_EMAIL } from "@/lib/demo";

/** Entrada própria da conta de demonstração: não usa código e nunca grava dados. */
export async function POST() {
  const user = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    include: { memberships: true },
  });
  if (!user || user.memberships.length === 0) {
    return NextResponse.json(
      { error: "A conta de demonstração não está disponível no momento." },
      { status: 404 },
    );
  }
  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true });
}
