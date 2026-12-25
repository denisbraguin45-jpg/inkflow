"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AccessStatusScreen({
  title,
  body,
  email,
}: {
  status: string;
  title: string;
  body: string;
  email: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(600px 420px at 70% 20%, rgba(224,163,90,0.14), transparent 65%), radial-gradient(500px 380px at 20% 85%, rgba(120,80,50,0.18), transparent 60%)",
        }}
      />
      <div className="card relative w-full max-w-lg p-8 text-center sm:p-10">
        <span className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
          <span className="inline-block h-2 w-2 rounded-full bg-copper" />
          INKFLOW
        </span>
        <h1 className="mt-8 font-display text-3xl leading-tight text-cream sm:text-4xl">{title}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">{body}</p>
        <p className="mt-6 truncate text-xs text-muted">{email}</p>
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={logout} disabled={busy} className="btn-primary">
            {busy ? "Saindo..." : "Sair da conta"}
          </button>
          <Link href="/" className="btn">
            Voltar ao site
          </Link>
        </div>
      </div>
    </main>
  );
}
