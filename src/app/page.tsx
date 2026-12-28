import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { appBaseUrl } from "@/lib/baseUrl";
import { SiteFooter, SiteHeader } from "@/components/public/SiteChrome";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    title: "INKFLOW — a tatuagem antes da agulha",
    description:
      "Simulador 3D de tatuagem para estúdios: veja o desenho no corpo em centímetros e envie um link interativo para o cliente aprovar.",
    url: appBaseUrl(),
    siteName: "INKFLOW",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/landing/hero.png", width: 880, height: 1184, alt: "Simulador 3D do INKFLOW" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "INKFLOW — a tatuagem antes da agulha",
    description:
      "Simulador 3D de tatuagem para estúdios: veja o desenho no corpo em centímetros e envie um link interativo para o cliente aprovar.",
    images: ["/landing/hero.png"],
  },
};

const FEATURES = [
  {
    n: "01",
    title: "Simulador corporal 3D",
    text: "Corpo masculino e feminino em escala real, com altura, massa e musculatura ajustáveis. Gire, aproxime e veja o desenho posicionado no corpo em centímetros.",
  },
  {
    n: "02",
    title: "Aplicação personalizada de tatuagens",
    text: "Importe o desenho em PNG ou JPG, escolha a região e ajuste tamanho, rotação, inclinação e opacidade. O decalque acompanha a curva do corpo.",
  },
  {
    n: "03",
    title: "Realidade aumentada pelo celular",
    text: "Abra o link da proposta no celular, ative a câmera e veja a tatuagem no seu próprio corpo antes de decidir.",
  },
  {
    n: "04",
    title: "Visualização de projetos",
    text: "Cada projeto guarda o corpo, as camadas de tatuagem e o histórico. Reabra quando quiser e evolua a ideia com o cliente.",
  },
  {
    n: "05",
    title: "Gestão de orçamentos",
    text: "Calcule horas, estilo, complexidade e região do corpo automaticamente. Ajuste o valor final e acompanhe aprovações em um só lugar.",
  },
  {
    n: "06",
    title: "Compartilhamento com clientes",
    text: "Envie um link privado por WhatsApp. O cliente gira o corpo, lê a proposta no celular e aprova ou pede alteração sem criar conta.",
  },
];

const STEPS = [
  { n: "1", title: "Importe o desenho", text: "O tatuador envia a arte para a biblioteca do estúdio." },
  { n: "2", title: "Personalize o posicionamento", text: "Escolha a região do corpo e ajuste tamanho e ângulo em centímetros." },
  { n: "3", title: "Prepare a experiência", text: "Salve o projeto com corpo 3D e organize o orçamento completo." },
  { n: "4", title: "Compartilhe um link privado", text: "Envie um endereço exclusivo daquela proposta para o cliente." },
  { n: "5", title: "O cliente vê no próprio corpo", text: "No celular, ele gira o modelo, usa a realidade aumentada e aprova." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden">
      <SiteHeader />
      <main>
      {/* Hero */}
      <section className="relative isolate">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(900px 520px at 78% 12%, rgba(224,163,90,0.16), transparent 62%), radial-gradient(700px 480px at 8% 78%, rgba(120,84,54,0.14), transparent 60%), linear-gradient(180deg, #0e0d0c 0%, #100f0d 100%)",
          }}
        />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-copper" />
              Plataforma de visualização de tatuagens
            </span>
            <h1 className="mt-7 font-display text-[2.65rem] leading-[1.04] text-cream sm:text-6xl xl:text-[4.2rem]">
              Visualize sua próxima tatuagem{" "}
              <span className="text-copper">antes mesmo de fazê-la.</span>
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-muted sm:text-lg">
              Uma nova maneira de criar, visualizar e apresentar projetos de tatuagem. Experimente a
              realidade aumentada, personalize desenhos e transforme ideias em projetos reais.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="#plataforma" className="btn-primary px-6 py-3 text-[16px]">
                Conhecer a plataforma
              </Link>
              <Link href="/solicitar-acesso" className="btn px-6 py-3 text-[16px]">
                Solicitar acesso
              </Link>
            </div>
            <dl className="mt-11 grid max-w-lg grid-cols-3 gap-5 border-t border-white/[0.07] pt-7 text-sm">
              <div>
                <dt className="font-display text-2xl text-cream">3D</dt>
                <dd className="mt-1 text-xs text-muted">corpo em escala real</dd>
              </div>
              <div>
                <dt className="font-display text-2xl text-cream">AR</dt>
                <dd className="mt-1 text-xs text-muted">veja no seu corpo</dd>
              </div>
              <div>
                <dt className="font-display text-2xl text-cream">Link</dt>
                <dd className="mt-1 text-xs text-muted">privado e interativo</dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[430px] animate-rise [animation-delay:120ms]">
            <div aria-hidden className="absolute -inset-8 rounded-full bg-copper/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-panel shadow-[0_40px_90px_-30px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5 text-[11px] uppercase tracking-[0.2em] text-muted">
                <span>Simulador 3D</span>
                <span className="flex items-center gap-1.5 text-copper">
                  <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-copper" />
                  tempo real
                </span>
              </div>
              <div className="relative">
                <Image
                  src="/landing/hero.png"
                  alt="Corpo 3D com tatuagem fine line no antebraço"
                  width={880}
                  height={1184}
                  priority
                  className="h-[470px] w-full object-cover object-top sm:h-[520px]"
                />
                <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-panel via-panel/70 to-transparent" />
                <div className="absolute left-4 top-4 rounded-xl border border-white/10 bg-black/55 px-3 py-2 text-[11px] text-cream backdrop-blur">
                  Antebraço direito · 8 × 12 cm
                </div>
                <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-copper/30 bg-black/55 px-3 py-1.5 text-[11px] text-copper backdrop-blur">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  Realidade aumentada
                </div>
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-panel/90 px-4 py-3 backdrop-blur">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-cream">Flor fine line</p>
                    <p className="mt-0.5 text-[11px] text-muted">Aplicada sobre a pele em 3D</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-copper px-2.5 py-1 text-[10px] font-semibold text-[#1a120a]">
                    ao vivo
                  </span>
                </div>
              </div>
            </div>

            <div className="absolute -left-4 bottom-24 hidden animate-float rounded-2xl border border-white/10 bg-panel/95 px-4 py-3 shadow-2xl backdrop-blur sm:block">
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Proposta</p>
              <p className="mt-1 font-display text-lg text-cream">Aprovada</p>
              <p className="text-[11px] text-copper">pelo link do cliente</p>
            </div>
          </div>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="plataforma" className="scroll-mt-24 border-t border-white/[0.05] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Plataforma</p>
            <h2 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">
              Tudo o que o estúdio precisa, do desenho à aprovação.
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-muted">
              O InkFlow reúne simulação em 3D, realidade aumentada e proposta comercial em um só
              fluxo, pensado para tatuadores e estúdios.
            </p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article
                key={f.n}
                className="group rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 transition duration-300 hover:-translate-y-0.5 hover:border-copper/40 hover:bg-white/[0.035]"
              >
                <span className="font-display text-sm text-copper">{f.n}</span>
                <h3 className="mt-3 font-display text-2xl text-cream">{f.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="scroll-mt-24 border-t border-white/[0.05] bg-panel/30 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Como funciona</p>
            <h2 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">
              Do desenho ao corpo do cliente em cinco passos.
            </h2>
          </div>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s) => (
              <li key={s.n} className="flex min-h-[210px] flex-col bg-base p-6">
                <span className="font-display text-4xl text-copper/80">{s.n}</span>
                <h3 className="mt-4 font-display text-xl leading-snug text-cream">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Demonstração */}
      <section id="demonstracao" className="scroll-mt-24 border-t border-white/[0.05] py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-panel">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(700px 420px at 85% 20%, rgba(224,163,90,0.16), transparent 60%), radial-gradient(500px 380px at 10% 90%, rgba(120,84,54,0.14), transparent 60%)",
              }}
            />
            <div className="relative grid items-center gap-12 p-8 sm:p-12 lg:grid-cols-[1.1fr_0.9fr] lg:p-16">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Demonstração</p>
                <h2 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">
                  Experimente uma proposta real, sem criar conta.
                </h2>
                <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-muted">
                  Abra a proposta de exemplo no celular ou no computador. Gire o corpo em 3D, aproxime
                  a tatuagem, use a realidade aumentada no seu corpo e veja como o cliente recebe a
                  proposta do estúdio.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link href="/q/demo" className="btn-primary px-5 py-3 text-[16px]">
                    Abrir demonstração 3D
                  </Link>
                  <Link href="/solicitar-acesso" className="btn px-5 py-3 text-[16px]">
                    Solicitar acesso
                  </Link>
                </div>
                <p className="mt-4 text-xs text-muted">
                  Sem login. A proposta de exemplo é somente leitura.
                </p>
              </div>

              <div className="mx-auto w-full max-w-[270px]">
                <div className="relative rounded-[2.4rem] border border-white/15 bg-black p-2.5 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
                  <div className="relative overflow-hidden rounded-[1.9rem] bg-panel">
                    <Image
                      src="/landing/hero.png"
                      alt="Prévia da tatuagem no celular com realidade aumentada"
                      width={880}
                      height={1184}
                      className="h-[430px] w-full object-cover object-top opacity-95"
                    />
                    <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35" />
                    <span aria-hidden className="absolute left-4 top-4 h-5 w-5 rounded-tl-md border-l-2 border-t-2 border-copper" />
                    <span aria-hidden className="absolute right-4 top-4 h-5 w-5 rounded-tr-md border-r-2 border-t-2 border-copper" />
                    <span aria-hidden className="absolute bottom-24 left-4 h-5 w-5 rounded-bl-md border-b-2 border-l-2 border-copper" />
                    <span aria-hidden className="absolute bottom-24 right-4 h-5 w-5 rounded-br-md border-b-2 border-r-2 border-copper" />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-copper/40 bg-black/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-copper backdrop-blur">
                        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-copper" />
                        câmera AR
                      </span>
                      <p className="mt-2 text-xs font-medium text-cream">Veja a tatuagem no seu corpo</p>
                      <p className="mt-0.5 text-[11px] text-white/60">Gire o corpo · aproxime · aprove</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sobre */}
      <section id="sobre" className="scroll-mt-24 border-t border-white/[0.05] py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Sobre</p>
            <h2 className="mt-4 font-display text-3xl leading-tight text-cream sm:text-4xl">
              Menos dúvida antes da agulha encostar.
            </h2>
          </div>
          <div className="space-y-4 text-sm leading-relaxed text-muted">
            <p>
              O InkFlow nasceu para aproximar tatuador e cliente: em vez de imaginar o resultado, o
              cliente gira o corpo em 3D, ajusta a percepção de tamanho e vê a arte aplicada na pele
              em realidade aumentada pelo celular.
            </p>
            <p>
              Para o estúdio, tudo fica reunido em um só lugar: biblioteca de desenhos, projetos,
              clientes e orçamentos com link privado de aprovação. O acesso à plataforma é liberado
              manualmente para cada estúdio, com controle total pelo administrador.
            </p>
          </div>
        </div>
      </section>

      {/* Acesso */}
      <section id="acesso" className="scroll-mt-24 border-t border-white/[0.05] py-20 sm:py-28">
        <div className="mx-auto max-w-4xl px-5 text-center sm:px-8">
          <div className="relative overflow-hidden rounded-[2rem] border border-copper/20 bg-gradient-to-b from-panel2/80 to-panel px-6 py-14 sm:px-14 sm:py-16">
            <div aria-hidden className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(520px 320px at 50% 0%, rgba(224,163,90,0.16), transparent 65%)" }} />
            <div className="relative">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-copper">Acesso controlado</p>
              <h2 className="mt-4 font-display text-4xl leading-tight text-cream sm:text-5xl">
                Tenha acesso ao InkFlow.
              </h2>
              <p className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-muted">
                Estamos preparando uma nova experiência para profissionais da tatuagem. Solicite
                acesso à plataforma.
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/solicitar-acesso" className="btn-primary px-6 py-3 text-[16px]">
                  Solicitar acesso
                </Link>
                <Link href="/login" className="btn px-6 py-3 text-[16px]">
                  Já tenho acesso
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}
