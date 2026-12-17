"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [step, setStep] = useState<"email" | "code">("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function verify(targetEmail: string, targetCode: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, code: targetCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível entrar.");
      router.replace("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
      setLoading(false);
    }
  }

  async function requestCode(targetEmail: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível enviar o código.");
      if (data.devCode) {
        // Em desenvolvimento o código aparece na tela e a entrada é automática.
        setDevCode(data.devCode);
        setCode(data.devCode);
        await verify(targetEmail, data.devCode);
      } else {
        setStep("code");
        setLoading(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar o código.");
      setLoading(false);
    }
  }

  function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    requestCode(email.trim().toLowerCase());
  }

  function submitCode(e: React.FormEvent) {
    e.preventDefault();
    verify(email.trim().toLowerCase(), code.trim());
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
          <span className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
            <span className="inline-block h-2 w-2 rounded-full bg-copper" />
            INKFLOW
          </span>
        </div>
        <div className="relative max-w-lg">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">
            Simulador 3D + orçamento
          </p>
          <h1 className="font-display text-5xl leading-[1.05] text-cream xl:text-6xl">
            A tatuagem antes da agulha encostar.
          </h1>
          <p className="mt-6 text-base leading-relaxed text-muted">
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
            <span className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
              <span className="inline-block h-2 w-2 rounded-full bg-copper" />
              INKFLOW
            </span>
          </div>
          <h2 className="font-display text-3xl text-cream">Entrar no estúdio</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Sem senha. Informe seu e-mail e receba um código de acesso de 6 dígitos. No primeiro
            acesso, seu estúdio é criado automaticamente.
          </p>

          {step === "email" ? (
            <form onSubmit={submitEmail} className="mt-8 space-y-4">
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
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Enviando..." : "Receber código de acesso"}
              </button>
            </form>
          ) : (
            <form onSubmit={submitCode} className="mt-8 space-y-4">
              <div>
                <label htmlFor="code" className="label">
                  Código enviado para {email}
                </label>
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="field text-center text-2xl tracking-[0.4em]"
                />
                {devCode && (
                  <p className="mt-2 text-xs text-copper">
                    Ambiente de desenvolvimento: use o código {devCode}.
                  </p>
                )}
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? "Entrando..." : "Entrar"}
              </button>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  setDevCode(null);
                  setError("");
                }}
              >
                Usar outro e-mail
              </button>
            </form>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <div className="my-7 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-muted">
            <span className="h-px flex-1 bg-line" />
            ou
            <span className="h-px flex-1 bg-line" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setEmail("demo@inkflow.app");
              requestCode("demo@inkflow.app");
            }}
            className="btn w-full"
          >
            Entrar no estúdio de demonstração
          </button>
          <p className="mt-6 text-center text-xs leading-relaxed text-muted">
            No beta local o código aparece aqui em desenvolvimento. Em produção, conecte o
            Supabase Auth (magic link/OTP) ou um provedor de e-mail.
          </p>
        </div>
      </section>
    </div>
  );
}
