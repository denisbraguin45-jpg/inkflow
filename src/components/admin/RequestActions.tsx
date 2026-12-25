"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RequestActions({
  id,
  status,
  notes,
  email,
}: {
  id: string;
  status: string;
  notes: string;
  email: string;
}) {
  const router = useRouter();
  const [note, setNote] = useState(notes);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [link, setLink] = useState("");
  const [emailed, setEmailed] = useState(false);

  async function run(action: "approve" | "reject" | "note", extra?: Record<string, unknown>) {
    setBusy(action);
    setError("");
    setInfo("");
    try {
      const res = await fetch(`/api/admin/requests/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível concluir a ação.");
      if (action === "approve") {
        setInfo(data.hasPassword ? "Usuário aprovado. Ele já tem senha e pode entrar." : "Solicitação aprovada. Envie o link de ativação ao usuário.");
        setLink(data.activationUrl || "");
        setEmailed(Boolean(data.emailed));
      } else if (action === "reject") {
        setInfo("Solicitação rejeitada.");
        setLink("");
      } else {
        setInfo("Observação salva.");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível concluir a ação.");
    } finally {
      setBusy("");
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
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button type="button" onClick={() => run("approve")} disabled={Boolean(busy)} className="btn-primary text-sm">
            {busy === "approve" ? "Aprovando..." : "Aprovar"}
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" onClick={() => run("reject")} disabled={Boolean(busy)} className="btn-danger text-sm">
            {busy === "reject" ? "Rejeitando..." : "Rejeitar"}
          </button>
        )}
      </div>

      <div>
        <label htmlFor={`notes-${id}`} className="label">
          Observações internas
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <textarea
            id={`notes-${id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={2000}
            placeholder="Anotações visíveis somente para administradores"
            className="field min-h-[44px] flex-1"
          />
          <button
            type="button"
            onClick={() => run("note", { notes: note })}
            disabled={Boolean(busy)}
            className="btn h-fit shrink-0 text-sm"
          >
            {busy === "note" ? "Salvando..." : "Salvar observação"}
          </button>
        </div>
      </div>

      {link && (
        <div className="rounded-xl border border-copper/30 bg-copper/[0.06] p-3">
          <p className="text-xs text-muted">
            Link de ativação para <span className="text-cream">{email}</span>
            {emailed ? " (enviado por e-mail)" : " (e-mail não configurado: copie e envie ao usuário)"}:
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input readOnly value={link} className="field flex-1 text-xs" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" onClick={copy} className="btn shrink-0 text-sm">
              Copiar link
            </button>
          </div>
        </div>
      )}

      {info && <p className="text-xs text-copper">{info}</p>}
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
