"use client";

import Link from "next/link";
import { useState } from "react";

export default function RecoverForm({ token }: { token: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [devUrl, setDevUrl] = useState("");

  async function requestLink(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível enviar o link.");
      setDone(data.message);
      if (data.devUrl) setDevUrl(data.devUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível enviar o link.");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("As senhas não são iguais.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível alterar a senha.");
      setDone("Senha alterada. Agora você já pode entrar com a nova senha.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="card p-6 sm:p-8">
        <p className="text-sm leading-relaxed text-cream">{done}</p>
        {devUrl && (
          <p className="mt-3 break-all text-xs text-copper">
            Ambiente de desenvolvimento:{" "}
            <a href={devUrl} className="underline">
              abrir link de redefinição
            </a>
          </p>
        )}
        <Link href="/login" className="btn-primary mt-6 w-full">
          Ir para o login
        </Link>
      </div>
    );
  }

  if (token) {
    return (
      <form onSubmit={resetPassword} className="card space-y-4 p-6 sm:p-8">
        <div>
          <label htmlFor="new-password" className="label">
            Nova senha
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            placeholder="Mínimo 8 caracteres, com letra e número"
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="label">
            Repita a nova senha
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="field"
          />
        </div>
        {error && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
        )}
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Salvando..." : "Salvar nova senha"}
        </button>
        <p className="text-center text-xs text-muted">
          <Link href="/recuperar-senha" className="text-copper hover:underline">
            Pedir um novo link
          </Link>
        </p>
      </form>
    );
  }

  return (
    <form onSubmit={requestLink} className="card space-y-4 p-6 sm:p-8">
      <div>
        <label htmlFor="recover-email" className="label">
          E-mail da conta
        </label>
        <input
          id="recover-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
          placeholder="voce@estudio.com"
        />
      </div>
      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>
      )}
      <button type="submit" disabled={loading} className="btn-primary w-full">
        {loading ? "Enviando..." : "Enviar link de recuperação"}
      </button>
      <p className="text-center text-xs text-muted">
        Lembrou a senha?{" "}
        <Link href="/login" className="text-copper hover:underline">
          Voltar ao login
        </Link>
      </p>
    </form>
  );
}
