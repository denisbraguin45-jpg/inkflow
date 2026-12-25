import { NextResponse } from "next/server";
import {
  allowAttempt,
  clientIp,
  hashToken,
  newToken,
  normalizeEmail,
  validEmail,
} from "@/lib/access";
import { appBaseUrl } from "@/lib/baseUrl";
import { prisma } from "@/lib/db";
import { isDemoEmail } from "@/lib/demo";
import { sendPasswordResetEmail } from "@/lib/mail";

const GENERIC = "Se este e-mail estiver cadastrado, enviaremos um link para redefinir a senha.";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  if (!validEmail(email)) {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }

  const ip = clientIp(req);
  if (!allowAttempt("forgot-ip", ip, 8, 15 * 60 * 1000) || !allowAttempt("forgot-email", email, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Muitos pedidos de recuperação. Aguarde alguns minutos e tente de novo." },
      { status: 429 },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  let devUrl: string | null = null;

  if (user && user.passwordHash && !isDemoEmail(email)) {
    await prisma.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } });
    const token = newToken();
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const url = `${appBaseUrl()}/recuperar-senha?token=${token}`;
    const result = await sendPasswordResetEmail(email, url);
    if (!result.sent) console.error(`[INKFLOW] Falha ao enviar redefinição para ${email}: ${result.reason}`);
    if (process.env.NODE_ENV !== "production") devUrl = url;
  }

  return NextResponse.json({ ok: true, message: GENERIC, ...(devUrl ? { devUrl } : {}) });
}
