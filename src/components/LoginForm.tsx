"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginForm({ nextPath = null }: { nextPath?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível entrar.");
      router.replace(nextPath || data.redirect || "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar.");
      setLoading(false);
    }
  }

  async function enterDemo() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível abrir a demonstração.");
      router.replace(nextPath || "/app");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível abrir a demonstração.");
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-panel p-12 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(600px 420px at 75% 20%, rgba(224,163,90,0.18), transparent 65%), radial-gradient(500px 380px at 15% 85%, rgba(120,80,50,0.22), transparent 60%)",
          }}
        />
        <div className="relative">
          <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
            <span className="inline-block h-2 w-2 rounded-full bg-copper" />
            INKFLOW
          </Link>
        </div>
        <div className="relative max-w-lg">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">
            Simulador 3D + orçamento
          </p>
          <h1 className="font-display text-5xl leading-[1.05] text-cream xl:text-6xl">
            A tatuagem antes da agulha encostar.
          </h1>
          <p className="mt-6 text-[16px] leading-relaxed text-muted">
            Importe o desenho, veja como ele fica no corpo em 3D, ajuste em centímetros e envie um
            link onde o cliente gira o corpo e aprova o orçamento.
          </p>
        </div>
        <div className="relative grid grid-cols-3 gap-6 border-t border-line pt-8 text-sm">
          <div>
            <p className="font-display text-3xl text-cream">3D</p>
            <p className="mt-1 text-muted">corpo com geometria real</p>
          </div>
          <div>
            <p className="font-display text-3xl text-cream">cm</p>
            <p className="mt-1 text-muted">tamanho exato no corpo</p>
          </div>
          <div>
            <p className="font-display text-3xl text-cream">link</p>
            <p className="mt-1 text-muted">cliente aprova sem conta</p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-6 py-14">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
              <span className="inline-block h-2 w-2 rounded-full bg-copper" />
              INKFLOW
            </Link>
          </div>
          <h2 className="font-display text-3xl text-cream">Entrar no InkFlow</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Acesse com o e-mail e a senha da sua conta aprovada.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="label">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@estudio.com"
                className="field"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="label">
                  Senha
                </label>
                <Link href="/recuperar-senha" className="mb-1.5 text-xs text-copper hover:underline">
                  Esqueci a senha
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                className="field"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <p className="mt-5 text-center text-sm text-muted">
            Ainda não tem acesso?{" "}
            <Link href="/solicitar-acesso" className="text-copper hover:underline">
              Solicitar acesso
            </Link>
          </p>

          <div className="my-7 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted">
            <span className="h-px flex-1 bg-line" />
            ou
            <span className="h-px flex-1 bg-line" />
          </div>

          <button type="button" disabled={loading} onClick={enterDemo} className="btn w-full">
            Entrar no estúdio de demonstração
          </button>
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            A demonstração é somente leitura: você pode explorar o editor, a biblioteca e a proposta
            de exemplo sem alterar dados.
          </p>
        </div>
      </section>
    </div>
  );
}
