"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewProjectForm({
  clients,
  readOnly = false,
}: {
  clients: { id: string; name: string }[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "Novo projeto", clientId: clientId || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível criar o projeto.");
      router.push(`/app/projects/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar o projeto.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end sm:p-5">
      <div>
        <label htmlFor="project-name" className="label">
          Nome do projeto
        </label>
        <input
          id="project-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: Flor fine line — antebraço direito"
          className="field"
          maxLength={100}
        />
      </div>
      <div>
        <label htmlFor="project-client" className="label">
          Cliente
        </label>
        <select id="project-client" value={clientId} onChange={(e) => setClientId(e.target.value)} className="field">
          <option value="">Sem cliente (definir depois)</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={loading || readOnly} className="btn-primary sm:mb-[1px]">
        {loading ? "Criando..." : readOnly ? "Somente leitura na demonstração" : "Criar projeto"}
      </button>
      {error && <p className="text-sm text-red-300 sm:col-span-3">{error}</p>}
    </form>
  );
}
