"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import type { ViewerApi } from "@/components/viewer/BodyViewer";
import { LANDING_BODY, LANDING_TATTOOS, type LandingTattoo } from "@/lib/landingTattoos";

const BodyViewer = dynamic(() => import("@/components/viewer/BodyViewer"), {
  ssr: false,
  loading: () => (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#e3ddd3] px-6 text-center text-xs text-[#6f665c]">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#b9ad9e] border-t-[#5d5348]" />
      Carregando a modelo 3D...
    </div>
  ),
});

const FEATURED = LANDING_TATTOOS.filter((t) => t.featured);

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
        <BodyViewer body={LANDING_BODY} tattoos={LANDING_TATTOOS} apiRef={apiRef} showcase className="h-full w-full" />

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

        {/* Atalhos de câmera: cada um aproxima uma arte aplicada no corpo */}
        <div className="absolute inset-x-4 bottom-[82px] flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => focus(null)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium backdrop-blur transition ${
              active === null
                ? "border-copper bg-copper text-[#1a120a]"
                : "border-white/15 bg-black/55 text-cream hover:border-copper/60"
            }`}
          >
            Corpo inteiro
          </button>
          {FEATURED.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => focus(t)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-medium backdrop-blur transition ${
                activeId === t.id
                  ? "border-copper bg-copper text-[#1a120a]"
                  : "border-white/15 bg-black/55 text-cream hover:border-copper/60"
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-panel/90 px-4 py-3 backdrop-blur">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-cream">
              {active ? active.name : "Modelos prontos InkFlow"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              {active ? `${active.widthCm} × ${active.heightCm} cm · aplique o seu no corpo` : "Gire a modelo e toque numa arte"}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-copper px-2.5 py-1 text-[10px] font-semibold text-[#1a120a]">
            ao vivo
          </span>
        </div>
      </div>
    </div>
  );
}
