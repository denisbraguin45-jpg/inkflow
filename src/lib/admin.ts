import type { Prisma } from "@/generated/prisma";
import { prisma } from "./db";

/** Registra toda ação administrativa (quem fez, o quê, em quem e quando). */
export async function logAdmin(
  adminId: string,
  action: string,
  targetUserId?: string | null,
  metadata?: Record<string, unknown>,
): Promise<void> {
  await prisma.adminLog.create({
    data: {
      adminId,
      action,
      targetUserId: targetUserId ?? null,
      metadata: (metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

export function statusLabel(status: string): { label: string; tone: string } {
  switch (status) {
    case "approved":
      return { label: "Aprovado", tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };
    case "pending":
      return { label: "Pendente", tone: "border-amber-500/30 bg-amber-500/10 text-amber-300" };
    case "rejected":
      return { label: "Rejeitado", tone: "border-red-500/30 bg-red-500/10 text-red-300" };
    case "suspended":
      return { label: "Suspenso", tone: "border-orange-500/30 bg-orange-500/10 text-orange-300" };
    default:
      return { label: status, tone: "border-line text-muted" };
  }
}
