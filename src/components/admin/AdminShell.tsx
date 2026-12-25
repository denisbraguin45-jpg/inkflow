"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/admin", label: "Visão geral" },
  { href: "/admin/solicitacoes", label: "Solicitações" },
  { href: "/admin/usuarios", label: "Usuários" },
  { href: "/admin/convites", label: "Convites" },
];

export default function AdminShell({
  adminEmail,
  children,
}: {
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-base/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="inline-block h-2 w-2 rounded-full bg-copper" />
              <span className="text-sm font-semibold tracking-[0.28em] text-cream">INKFLOW</span>
            </Link>
            <span className="pill border-copper/30 bg-copper/10 text-copper">Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/app" className="hidden text-xs text-muted transition hover:text-cream sm:inline">
              Ir para o app
            </Link>
            <span className="hidden max-w-[200px] truncate text-xs text-muted md:inline">{adminEmail}</span>
            <button type="button" onClick={logout} disabled={busy} className="btn-ghost px-2 py-1.5 text-xs">
              Sair
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs transition sm:text-sm ${
                isActive(item.href) ? "bg-copper/15 font-medium text-copper" : "text-muted hover:text-cream"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
