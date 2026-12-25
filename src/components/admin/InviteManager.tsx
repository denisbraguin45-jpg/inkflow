"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface InviteRow {
  id: string;
  email: string;
  kind: string;
  studioName: string;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

function fmt(value: string): string {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function invStatus(i: InviteRow): { label: string; tone: string } {
  if (i.acceptedAt) return { label: "Utilizado", tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" };
  if (i.revokedAt) return { label: "Revogado", tone: "border-red-500/30 bg-red-500/10 text-red-300" };
  if (new Date(i.expiresAt) <= new Date()) return { label: "Expirado", tone: "border-line text-muted" };
  return { label: "Ativo", tone: "border-amber-500/30 bg-amber-500/10 text-amber-300" };
}

export default function InviteManager({ invitations }: { invitations: InviteRow[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [studioName, setStudioName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [link, setLink] = useState("");
  const [emailed, setEmailed] = useState(false);
  const [revoking, setRevoking] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    setLink("");
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, studioName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível criar o convite.");
      setLink(data.url);
      setEmailed(Boolean(data.emailed));
      setInfo(`Convite criado para ${email}.`);
      setEmail("");
      setStudioName("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar o convite.");
    } finally {
      setLoading(false);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm("Revogar este convite? O link deixa de funcionar.")) return;
    setRevoking(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/invitations/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível revogar.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível revogar.");
    } finally {
      setRevoking("");
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setInfo("Link copiado.");
    } catch {
      setInfo("Selecione o link e copie manualmente.");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="card grid gap-3 p-5 sm:grid-cols-[1.2fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="invite-email" className="label">
            E-mail do convidado
          </label>
          <input
            id="invite-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="pessoa@estudio.com"
          />
        </div>
        <div>
          <label htmlFor="invite-studio" className="label">
            Nome do estúdio (opcional)
          </label>
          <input
            id="invite-studio"
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="field"
            placeholder="Se vazio, o usuário informa"
            maxLength={100}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? "Gerando..." : "Gerar convite"}
        </button>
      </form>

      {info && <p className="text-xs text-copper">{info}</p>}
      {error && <p className="text-xs text-red-300">{error}</p>}

      {link && (
        <div className="rounded-xl border border-copper/30 bg-copper/[0.06] p-4">
          <p className="text-xs text-muted">
            {emailed ? "Convite enviado por e-mail. Link:" : "E-mail não configurado: copie e envie o link ao convidado."}
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input readOnly value={link} className="field flex-1 text-xs" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" onClick={copy} className="btn shrink-0 text-sm">
              Copiar link
            </button>
          </div>
        </div>
      )}

      <section>
        <h2 className="font-display text-xl text-cream">Convites e links recentes</h2>
        {invitations.length === 0 ? (
          <div className="card mt-3 px-5 py-10 text-center text-sm text-muted">Nenhum convite criado ainda.</div>
        ) : (
          <div className="mt-3 space-y-2">
            {invitations.map((i) => {
              const st = invStatus(i);
              const active = st.label === "Ativo";
              return (
                <div key={i.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-all text-sm text-cream">{i.email}</p>
                      <span className={`pill ${st.tone}`}>{st.label}</span>
                      {i.kind !== "invite" && (
                        <span className="pill border-line text-muted">
                          {i.kind === "approval" ? "ativação" : "admin"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Criado em {fmt(i.createdAt)} · Expira em {fmt(i.expiresAt)}
                      {i.studioName ? ` · ${i.studioName}` : ""}
                    </p>
                  </div>
                  {active && (
                    <button
                      type="button"
                      onClick={() => revoke(i.id)}
                      disabled={revoking === i.id}
                      className="btn-danger shrink-0 self-start text-xs sm:self-auto"
                    >
                      {revoking === i.id ? "Revogando..." : "Revogar"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
