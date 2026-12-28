import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-base/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
          <span className="inline-block h-2 w-2 rounded-full bg-copper" />
          INKFLOW
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
          <Link href="/#plataforma" className="transition hover:text-cream">
            Funcionalidades
          </Link>
          <Link href="/#como-funciona" className="transition hover:text-cream">
            Como funciona
          </Link>
          <Link href="/#demonstracao" className="transition hover:text-cream">
            Demonstração
          </Link>
          <Link href="/precos" className="transition hover:text-cream">
            Planos
          </Link>
          <Link href="/#acesso" className="transition hover:text-cream">
            Acesso
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost px-3 py-2 text-sm">
            Login
          </Link>
          <Link href="/solicitar-acesso" className="btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm">
            Solicitar acesso
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-panel/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-[0.32em] text-cream">
            <span className="inline-block h-2 w-2 rounded-full bg-copper" />
            INKFLOW
          </Link>
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted">
            Plataforma de visualização e planejamento de tatuagens em 3D, com realidade aumentada e
            propostas compartilhadas com o cliente.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          <Link href="/#sobre" className="transition hover:text-cream">
            Sobre
          </Link>
          <Link href="/precos" className="transition hover:text-cream">
            Planos
          </Link>
          <a href="mailto:contato@inkflow.app" className="transition hover:text-cream">
            Contato
          </a>
          <Link href="/termos" className="transition hover:text-cream">
            Termos
          </Link>
          <Link href="/privacidade" className="transition hover:text-cream">
            Privacidade
          </Link>
          <Link href="/login" className="transition hover:text-cream">
            Login
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/[0.05] px-5 py-4 text-center text-[11px] text-muted sm:px-8">
        © {new Date().getFullYear()} InkFlow. Todos os direitos reservados.
      </div>
    </footer>
  );
}

export function PublicPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
