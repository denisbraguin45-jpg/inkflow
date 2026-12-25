export function brl(value: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }).format(value || 0);
}

export function dateShort(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(d);
}

export function dateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
}

/** Data ISO (AAAA-MM-DD) no formato brasileiro (DD/MM/AAAA). */
export function dateBr(iso: string | null | undefined): string {
  if (!iso) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return iso;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function onlyDigits(v: string): string {
  return (v || "").replace(/\D/g, "");
}

export function whatsappLink(phone: string, message?: string): string {
  const digits = onlyDigits(phone);
  const full = digits.length <= 11 ? `55${digits}` : digits;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${full}${text}`;
}

export const QUOTE_STATUS: Record<string, { label: string; tone: string }> = {
  DRAFT: { label: "Rascunho", tone: "bg-panel2 text-muted border-line" },
  SENT: { label: "Enviado", tone: "bg-sky-500/10 text-sky-300 border-sky-500/30" },
  APPROVED: { label: "Aprovado", tone: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" },
  CHANGE_REQUESTED: { label: "Alteração solicitada", tone: "bg-amber-500/10 text-amber-300 border-amber-500/30" },
  REVOKED: { label: "Link revogado", tone: "bg-red-500/10 text-red-300 border-red-500/30" },
};

export function statusInfo(status: string) {
  return QUOTE_STATUS[status] ?? QUOTE_STATUS.DRAFT;
}

export function formatCm(cm: number): string {
  const rounded = Math.round(cm * 10) / 10;
  return `${rounded.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm`;
}
