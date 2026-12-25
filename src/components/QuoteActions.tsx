"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { whatsappLink } from "@/lib/format";

export default function QuoteActions({
  quoteId,
  initialUrl,
  status,
  clientName,
  clientWhatsapp,
  studioName,
  projectName,
  readOnly = false,
}: {
  quoteId: string;
  initialUrl: string;
  status: string;
  clientName: string;
  clientWhatsapp: string;
  studioName: string;
  projectName: string;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const revoked = status === "REVOKED";
  const message = `Olá, ${clientName}! Aqui está a proposta de ${projectName} feita no estúdio ${studioName}: ${url}\n\nVocê pode girar o corpo no link, ver as medidas e aprovar por lá.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Não foi possível copiar. Selecione o link manualmente.");
    }
  }

  async function action(kind: "regenerate" | "revoke") {
    if (kind === "regenerate") {
      const ok = window.confirm(
        "Gerar um novo link com o estado atual do projeto? O link anterior deixa de funcionar.",
      );
      if (!ok) return;
    } else {
      const ok = window.confirm("Revogar este link? O cliente não conseguirá mais abrir a proposta.");
      if (!ok) return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: kind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível concluir a ação.");
      if (kind === "regenerate" && data.url) setUrl(data.url);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível concluir a ação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-display text-xl text-cream">Link do cliente</h2>
      {revoked ? (
        <p className="mt-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          Este link foi revogado. Gere um novo link para reenviar a proposta.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            O cliente abre no celular ou no computador, gira o corpo e aprova sem criar conta.
          </p>
          <input readOnly value={url} aria-label="Link público do orçamento" className="field mt-3 text-xs" onFocus={(e) => e.currentTarget.select()} />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={copy} className="btn">
              {copied ? "Copiado!" : "Copiar link"}
            </button>
            <a href={url} target="_blank" rel="noreferrer" className="btn">
              Abrir link
            </a>
            <a
              href={clientWhatsapp ? whatsappLink(clientWhatsapp, message) : `https://wa.me/?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-primary col-span-2"
            >
              Enviar no WhatsApp
            </a>
          </div>
        </>
      )}

      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}

      {readOnly ? (
        <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-muted">
          Conta de demonstração: os botões de atualizar e revogar link ficam desativados.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" onClick={() => action("regenerate")} disabled={busy} className="btn text-xs">
            {busy ? "Aguarde..." : revoked ? "Gerar novo link" : "Regenerar link"}
          </button>
          {!revoked && (
            <button type="button" onClick={() => action("revoke")} disabled={busy} className="btn-danger text-xs">
              Revogar link
            </button>
          )}
        </div>
      )}
    </section>
  );
}
