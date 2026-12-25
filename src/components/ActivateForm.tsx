"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ActivateForm({
  token,
  email,
  defaultName,
  defaultPhone,
  defaultStudioName,
  needsStudio,
}: {
  token: string;
  email: string;
  defaultName: string;
  defaultPhone: string;
  defaultStudioName: string;
  needsStudio: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [studioName, setStudioName] = useState(defaultStudioName);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("As senhas não são iguais.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, phone, studioName, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível ativar o acesso.");
      router.replace(data.redirect || "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível ativar o acesso.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-6 sm:p-8">
      <div>
        <label htmlFor="activate-email" className="label">
          E-mail
        </label>
        <input id="activate-email" type="email" value={email} readOnly disabled className="field opacity-70" />
      </div>
      <div>
        <label htmlFor="activate-name" className="label">
          Nome
        </label>
        <input
          id="activate-name"
          required={!defaultName}
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="field"
          maxLength={100}
        />
      </div>
      <div>
        <label htmlFor="activate-phone" className="label">
          Telefone
        </label>
        <input
          id="activate-phone"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="field"
          placeholder="(11) 99999-0000"
          maxLength={30}
        />
      </div>
      {needsStudio && (
        <div>
          <label htmlFor="activate-studio" className="label">
            Nome do estúdio
          </label>
          <input
            id="activate-studio"
            required
            value={studioName}
            onChange={(e) => setStudioName(e.target.value)}
            className="field"
            placeholder="Nome do seu estúdio"
            maxLength={100}
          />
        </div>
      )}
      <div>
        <label htmlFor="activate-password" className="label">
          Crie sua senha
        </label>
        <input
          id="activate-password"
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
        <label htmlFor="activate-confirm" className="label">
          Repita a senha
        </label>
        <input
          id="activate-confirm"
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
        {loading ? "Ativando..." : "Ativar acesso e entrar"}
      </button>
    </form>
  );
}
