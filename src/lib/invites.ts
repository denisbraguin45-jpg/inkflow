import { appBaseUrl } from "./baseUrl";
import { hashToken, newToken } from "./access";
import { prisma } from "./db";
import { sendAccessLinkEmail } from "./mail";

export const INVITE_DAYS = 7;

export type InvitationKind = "invite" | "approval" | "admin";

/** Cria um convite/link de uso único. Só o hash do token fica guardado no banco. */
export async function createInvitation(opts: {
  email: string;
  kind: InvitationKind;
  studioName?: string;
  organizationId?: string | null;
  createdBy?: string | null;
  notify?: boolean;
}): Promise<{ id: string; url: string; expiresAt: Date; emailed: boolean }> {
  const email = opts.email.trim().toLowerCase();
  const token = newToken();
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000);
  const invitation = await prisma.invitation.create({
    data: {
      email,
      kind: opts.kind,
      studioName: (opts.studioName ?? "").trim().slice(0, 100),
      organizationId: opts.organizationId ?? null,
      tokenHash: hashToken(token),
      expiresAt,
      createdBy: opts.createdBy ?? null,
    },
  });
  const url = `${appBaseUrl()}/convite/${token}`;
  let emailed = false;
  if (opts.notify !== false) {
    const result = await sendAccessLinkEmail(email, url, opts.kind);
    emailed = result.sent;
  }
  return { id: invitation.id, url, expiresAt, emailed };
}

export function invitationUrl(token: string): string {
  return `${appBaseUrl()}/convite/${token}`;
}
