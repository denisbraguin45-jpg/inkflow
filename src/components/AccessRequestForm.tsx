"use client";

import Link from "next/link";
import { useState } from "react";

export default function AccessRequestForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [studioName, setStudioName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/access-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, studioName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível enviar a solicitação.");
      setDone(data.message || "Solicitação enviada.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar a solicitação.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="card p-8">
        <span className="pill border-emerald-500/30 bg-emerald-500/10 text-emerald-300">Solicitação recebida</span>
        <h2 className="mt-4 font-display text-3xl text-cream">Obrigado pelo interesse.</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{done}</p>
        <div className="mt-7 flex flex-col gap-2 sm:flex-row">
          <Link href="/login" className="btn-primary">
            Ir para o login
          </Link>
          <Link href="/" className="btn">
            Voltar ao site
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
      <div>
        <label htmlFor="fullName" className="label">
          Nome completo
        </label>
        <input
          id="fullName"
          required
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="field"
          placeholder="Seu nome"
          maxLength={100}
        />
      </div>
      <div>
        <label htmlFor="email" className="label">
          E-mail
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
          placeholder="voce@estudio.com"
          maxLength={200}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className="label">
            Telefone
          </label>
          <input
            id="phone"
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="field"
            placeholder="(11) 99999-0000"
            maxLength={30}
          />
        </div>
        <div>
          <label htmlFor="studioName" className="label">
            Nome do estúdio
          </label>
          <input
            id="studioName"
            required
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="field"
            placeholder="Nome do seu estúdio"
            maxLength={100}
          />
        </div>
      </div>
      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Enviando..." : "Enviar solicitação"}
      </button>
      <p className="text-xs leading-relaxed text-muted">
        Ao enviar, você concorda com os{" "}
        <Link href="/termos" className="text-copper hover:underline">
          Termos
        </Link>{" "}
        e a{" "}
        <Link href="/privacidade" className="text-copper hover:underline">
          Política de Privacidade
        </Link>
        .
      </p>
    </form>
  );
}
