"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/app", label: "Painel" },
  { href: "/app/simulator", label: "Simulador" },
  { href: "/app/projects", label: "Projetos" },
  { href: "/app/library", label: "Biblioteca" },
  { href: "/app/quotes", label: "Orçamentos" },
  { href: "/app/clients", label: "Clientes" },
  { href: "/app/settings", label: "Configurações" },
];

function Icon({ name, className }: { name: string; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    className: className ?? "h-[18px] w-[18px]",
    "aria-hidden": true,
  };
  switch (name) {
    case "Painel":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="16" width="7" height="5" rx="1.5" />
        </svg>
      );
    case "Simulador":
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2.4" />
          <path d="M5 9.5h14M12 7.4v6M12 13.4 8.2 21M12 13.4l3.8 7.6" />
        </svg>
      );
    case "Projetos":
      return (
        <svg {...common}>
          <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        </svg>
      );
    case "Biblioteca":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-4.5-4.5L9 18" />
        </svg>
      );
    case "Orçamentos":
      return (
        <svg {...common}>
          <path d="M6 2h9l4 4v16H6Z" />
          <path d="M14 2v5h5M9 12h6M9 16h6M9 8h2" />
        </svg>
      );
    case "Clientes":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5.5a3 3 0 0 1 0 5.6M18 20a6 6 0 0 0-2-4.5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.7a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.01A1.7 1.7 0 0 0 21 10.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.03Z" />
        </svg>
      );
  }
}

export default function AppShell({
  studioName,
  planLabel,
  userName,
  isAdmin = false,
  children,
}: {
  studioName: string;
  planLabel: string;
  userName: string;
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const isActive = (href: string) =>
    href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-line bg-panel/70 p-5 md:flex">
        <Link href="/app" className="flex items-center gap-2.5 px-2 py-1">
          <span className="inline-block h-2 w-2 rounded-full bg-copper" />
          <span className="text-sm font-semibold tracking-[0.3em] text-cream">INKFLOW</span>
        </Link>
        <div className="mt-6 rounded-xl border border-line bg-panel2/60 p-3">
          <p className="truncate text-sm font-medium text-cream">{studioName}</p>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-copper">Plano {planLabel}</p>
        </div>
        <nav className="mt-6 flex-1 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                isActive(item.href)
                  ? "bg-copper/10 font-medium text-copper"
                  : "text-muted hover:bg-panel2 hover:text-cream"
              }`}
            >
              <Icon name={item.label} />
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              href="/admin"
              className="mt-2 flex items-center gap-3 rounded-xl border border-copper/30 px-3 py-2.5 text-sm text-copper transition hover:bg-copper/10"
            >
              <Icon name="Simulador" />
              Administração
            </Link>
          )}
        </nav>
        <div className="border-t border-line pt-4">
          <p className="truncate px-2 text-xs text-muted">{userName}</p>
          <button type="button" onClick={logout} disabled={busy} className="btn-ghost mt-1 w-full justify-start">
            Sair
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-base/90 backdrop-blur md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <Link href="/app" className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-copper" />
              <span className="text-sm font-semibold tracking-[0.28em]">INKFLOW</span>
            </Link>
            <button type="button" onClick={logout} disabled={busy} className="text-xs text-muted">
              Sair
            </button>
          </div>
          <nav className="grid grid-cols-4 gap-1 px-3 pb-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`truncate rounded-lg px-1.5 py-1.5 text-center text-[11px] transition ${
                  isActive(item.href) ? "bg-copper/15 font-medium text-copper" : "text-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                href="/admin"
                className="truncate rounded-lg px-1.5 py-1.5 text-center text-[11px] text-copper"
              >
                Admin
              </Link>
            )}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
