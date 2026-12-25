"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ClientForm({ readOnly = false }: { readOnly?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, whatsapp, notes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível cadastrar.");
      setName("");
      setWhatsapp("");
      setNotes("");
      setMessage("Cliente cadastrado.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível cadastrar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card h-fit space-y-4 p-5">
      <h2 className="font-display text-xl text-cream">Novo cliente</h2>
      <div>
        <label htmlFor="client-name" className="label">
          Nome
        </label>
        <input id="client-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="field" placeholder="Ex.: Mariana Alves" />
      </div>
      <div>
        <label htmlFor="client-whatsapp" className="label">
          WhatsApp
        </label>
        <input
          id="client-whatsapp"
          value={whatsapp}
          onChange={(e) => setWhatsapp(e.target.value)}
          className="field"
          placeholder="(11) 98888-7777"
          inputMode="tel"
        />
      </div>
      <div>
        <label htmlFor="client-notes" className="label">
          Observações
        </label>
        <textarea
          id="client-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="field min-h-20 resize-y"
          placeholder="Estilo preferido, pele, histórico de sessões..."
          maxLength={1000}
        />
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}
      {message && <p className="text-sm text-emerald-300">{message}</p>}
      <button type="submit" disabled={loading || readOnly} className="btn-primary w-full">
        {loading ? "Salvando..." : readOnly ? "Somente leitura na demonstração" : "Cadastrar cliente"}
      </button>
    </form>
  );
}
