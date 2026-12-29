"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import type { ViewerApi } from "@/components/viewer/BodyViewer";
import { LANDING_BODY, LANDING_TATTOOS, type LandingTattoo } from "@/lib/landingTattoos";

const BodyViewer = dynamic(() => import("@/components/viewer/BodyViewer"), {
  ssr: false,
  loading: () => (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#1a1917] px-6 text-center text-xs text-[#b9ad9e]">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#4a453f] border-t-[#e0a35a]" />
      Carregando a modelo 3D...
    </div>
  ),
});

const FEATURED = LANDING_TATTOOS.filter((t) => t.featured);
/** Abre a mesma boneca no campo de edição do simulador (conta demo). */
const SIMULATOR_HREF = `/login?next=${encodeURIComponent("/app/simulator?vitrine=1")}`;

export default function HeroShowcase() {
  const apiRef = useRef<ViewerApi | null>(null);
  const [activeId, setActiveId] = useState<string>("");

  const active = LANDING_TATTOOS.find((t) => t.id === activeId) ?? null;

  function focus(t: LandingTattoo | null) {
    if (!t) {
      setActiveId("");
      apiRef.current?.resetCamera();
      return;
    }
    setActiveId(t.id);
    apiRef.current?.focusTattoo({
      faceIndex: t.faceIndex,
      baryU: t.baryU,
      baryV: t.baryV,
      baryW: t.baryW,
      widthCm: t.widthCm,
      heightCm: t.heightCm,
    });
  }

  return (
    <div className="relative">
      <div className="relative h-[470px] w-full overflow-hidden sm:h-[520px]">
        <BodyViewer body={LANDING_BODY} tattoos={LANDING_TATTOOS} apiRef={apiRef} showcase mannequin className="h-full w-full" />

        <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-white/10 bg-black/55 px-3 py-2 text-[11px] text-cream backdrop-blur">
          {LANDING_TATTOOS.length} artes no corpo · catálogo CC0
        </div>
        <div className="pointer-events-none absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-copper/30 bg-black/55 px-3 py-1.5 text-[11px] text-copper backdrop-blur">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          Simulador 3D
        </div>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-panel/90 px-3 py-2.5 backdrop-blur">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-cream">
              {active ? active.name : "Boneca 3D · Modelos prontos InkFlow"}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-muted">
              {active ? `${active.widthCm} × ${active.heightCm} cm · aplique o seu no corpo` : "Arraste para girar · escolha uma arte"}
            </p>
          </div>
          <Link
            href={SIMULATOR_HREF}
            className="pointer-events-auto shrink-0 rounded-full bg-copper px-2.5 py-1.5 text-[10px] font-semibold text-[#1a120a] transition hover:brightness-110"
          >
            Abrir no simulador
          </Link>
        </div>
      </div>

      {/* Atalhos de câmera: fora do corpo, cada um aproxima uma arte aplicada */}
      <div className="flex flex-wrap gap-1.5 border-t border-line bg-panel px-4 py-3">
        <button
          type="button"
          onClick={() => focus(null)}
          className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
            active === null
              ? "border-copper bg-copper text-[#1a120a]"
              : "border-line bg-white/[0.03] text-cream hover:border-copper/60"
          }`}
        >
          Corpo inteiro
        </button>
        {FEATURED.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => focus(t)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
              activeId === t.id
                ? "border-copper bg-copper text-[#1a120a]"
                : "border-line bg-white/[0.03] text-cream hover:border-copper/60"
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}
