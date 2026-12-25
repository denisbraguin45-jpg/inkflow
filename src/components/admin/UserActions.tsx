"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function UserActions({
  id,
  email,
  status,
  plan,
  planOptions,
  hasPassword,
  isSelf,
  isSuper,
  isDemo,
}: {
  id: string;
  email: string;
  status: string;
  plan: string;
  planOptions: { id: string; name: string }[];
  hasPassword: boolean;
  isSelf: boolean;
  isSuper: boolean;
  isDemo: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [selectedPlan, setSelectedPlan] = useState(plan || planOptions[0]?.id || "trial");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [link, setLink] = useState("");
  const [emailed, setEmailed] = useState(false);

  async function run(action: string, extra?: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(action);
    setError("");
    setInfo("");
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível concluir a ação.");
      if (action === "newlink" || (action !== "delete" && data.activationUrl)) {
        setLink(data.activationUrl || "");
        setEmailed(Boolean(data.emailed));
        setInfo("Link de acesso gerado.");
      } else if (action === "plan") {
        setInfo(`Plano alterado para ${data.planLabel}.`);
      } else if (action === "delete") {
        setInfo(`Conta ${email} excluída.`);
      } else {
        setInfo("Ação concluída.");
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
      <div className="flex flex-wrap items-center gap-2">
        {!isSuper && status !== "approved" && (
          <button type="button" onClick={() => run("approve")} disabled={Boolean(busy)} className="btn-primary text-xs">
            {status === "suspended" ? "Reativar" : "Aprovar"}
          </button>
        )}
        {!isSuper && status === "approved" && !isDemo && (
          <button
            type="button"
            onClick={() => run("suspend", undefined, `Suspender o acesso de ${email}?`)}
            disabled={Boolean(busy)}
            className="btn-danger text-xs"
          >
            Suspender
          </button>
        )}
        {!isSuper && status !== "rejected" && !isDemo && (
          <button type="button" onClick={() => run("reject")} disabled={Boolean(busy)} className="btn text-xs">
            Rejeitar
          </button>
        )}
        {!isDemo && (
          <button type="button" onClick={() => run("newlink")} disabled={Boolean(busy)} className="btn text-xs">
            {hasPassword ? "Gerar link de redefinição" : "Gerar link de acesso"}
          </button>
        )}
        {!isSuper && !isDemo && (
          <button
            type="button"
            onClick={() => run("delete", undefined, `Excluir a conta ${email} e os dados do estúdio? Esta ação não pode ser desfeita.`)}
            disabled={Boolean(busy) || isSelf}
            className="btn-danger text-xs"
            title={isSelf ? "Você não pode excluir a própria conta" : undefined}
          >
            Excluir conta
          </button>
        )}
      </div>

      {!isSelf && !isSuper && planOptions.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`plan-${id}`} className="text-xs text-muted">
            Plano
          </label>
          <select
            id={`plan-${id}`}
            value={selectedPlan}
            onChange={(e) => setSelectedPlan(e.target.value)}
            className="field w-auto py-1.5 text-xs"
          >
            {planOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => run("plan", { plan: selectedPlan })}
            disabled={Boolean(busy) || selectedPlan === plan}
            className="btn text-xs"
          >
            {busy === "plan" ? "Alterando..." : "Alterar plano"}
          </button>
        </div>
      )}

      {link && (
        <div className="rounded-xl border border-copper/30 bg-copper/[0.06] p-3">
          <p className="text-xs text-muted">
            Link de uso único para <span className="text-cream">{email}</span>
            {emailed ? " (enviado por e-mail)" : " (copie e envie ao usuário)"}:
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
