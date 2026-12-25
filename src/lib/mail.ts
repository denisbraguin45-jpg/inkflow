/**
 * Envio de e-mails transacionais pela API do Resend.
 * Variáveis: RESEND_API_KEY (obrigatória para enviar) e MAIL_FROM (remetente verificado).
 * Sem a chave, o envio falha de forma controlada e o administrador pode copiar o link.
 */
export async function sendMail(opts: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return { sent: false, reason: "RESEND_API_KEY não configurada" };
  const from = process.env.MAIL_FROM?.trim() || "INKFLOW <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, text: opts.text, html: opts.html }),
    });
    if (!res.ok) return { sent: false, reason: `Resend respondeu HTTP ${res.status}` };
    return { sent: true };
  } catch {
    return { sent: false, reason: "falha de rede ao chamar o Resend" };
  }
}

function layout(title: string, intro: string, buttonLabel: string, url: string, footer: string): string {
  return `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0e0d0c;color:#f5efe6;padding:32px">
  <p style="margin:0 0 8px;font-size:12px;letter-spacing:.24em;color:#e0a35a">INKFLOW</p>
  <h1 style="margin:0 0 16px;font-size:24px">${title}</h1>
  <p style="margin:0 0 22px;color:#a79d91;line-height:1.6">${intro}</p>
  <a href="${url}" style="display:inline-block;background:#e0a35a;color:#1a120a;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:10px">${buttonLabel}</a>
  <p style="margin:22px 0 0;font-size:12px;color:#a79d91;word-break:break-all">${url}</p>
  <p style="margin:18px 0 0;font-size:12px;color:#a79d91">${footer}</p>
</div>`;
}

export async function sendAccessLinkEmail(
  email: string,
  url: string,
  kind: "invite" | "approval" | "admin",
): Promise<{ sent: boolean; reason?: string }> {
  const subject =
    kind === "invite"
      ? "Você foi convidado para o INKFLOW"
      : kind === "approval"
        ? "Seu acesso ao INKFLOW foi aprovado"
        : "Ative seu acesso de administrador do INKFLOW";
  const intro =
    kind === "approval"
      ? "Sua solicitação de acesso foi aprovada. Crie sua senha para entrar na plataforma."
      : "Use o botão abaixo para criar sua senha e ativar sua conta. O link vale por 7 dias e só pode ser usado uma vez.";
  return sendMail({
    to: email,
    subject,
    text: `${subject}. Acesse: ${url}`,
    html: layout("Ative sua conta", intro, "Criar minha senha", url, "Se você não esperava este e-mail, ignore-o."),
  });
}

export async function sendPasswordResetEmail(
  email: string,
  url: string,
): Promise<{ sent: boolean; reason?: string }> {
  return sendMail({
    to: email,
    subject: "Redefinir sua senha do INKFLOW",
    text: `Redefina sua senha do INKFLOW: ${url}`,
    html: layout(
      "Redefinir senha",
      "Recebemos um pedido para redefinir sua senha. O link vale por 1 hora e só pode ser usado uma vez.",
      "Criar nova senha",
      url,
      "Se você não pediu a redefinição, ignore este e-mail.",
    ),
  });
}
