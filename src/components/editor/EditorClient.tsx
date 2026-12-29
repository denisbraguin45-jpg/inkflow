"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BodyViewer, { type TattooFocus, type ViewerApi } from "@/components/viewer/BodyViewer";
import { StatusPill } from "@/components/ui";
import {
  BODY_PRESETS,
  HEIGHT_RANGE,
  SKIN_TONES,
  normalizeBody,
  type BodyParams,
  type BodyPreset,
} from "@/lib/bodyParams";
import { brl, formatCm, whatsappLink } from "@/lib/format";
import { COMPLEXITY_LABELS, computePrice, quoteFactors, roundMoney, type PriceSettingsData } from "@/lib/pricing";
import { REGION_VIEWS } from "@/lib/regions";
import type { AnchorInput, AssetLite, TattooData } from "@/lib/types";
import { useEditorStore } from "@/store/editor";

interface LatestQuoteProp {
  id: string;
  status: string;
  token: string;
  url: string;
  region: string;
  dimensions: string;
  style: string;
  complexity: string;
  hours: number;
  sessions: number;
  notes: string;
  validUntil: string;
  computedPrice: number;
  finalPrice: number;
  changeMessage: string;
}

interface Props {
  project: {
    id: string;
    name: string;
    clientId: string | null;
    clientName: string | null;
    body: BodyParams;
    tattoos: TattooData[];
  };
  clients: { id: string; name: string; whatsapp: string }[];
  assets: AssetLite[];
  starterAssets: AssetLite[];
  settings: PriceSettingsData;
  studioName: string;
  studioWhatsapp: string;
  baseUrl: string;
  defaultValidUntil: string;
  latestQuote: LatestQuoteProp | null;
  readOnly?: boolean;
  /** Vitrine da página inicial: mostra a boneca branca. */
  mannequin?: boolean;
}

interface QuoteForm {
  region: string;
  dimensions: string;
  style: string;
  complexity: string;
  hours: number;
  sessions: number;
  notes: string;
  validUntil: string;
}

function slugify(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60) || "simulacao";
}

export default function EditorClient({
  project,
  clients,
  assets,
  starterAssets,
  settings,
  studioName,
  baseUrl,
  defaultValidUntil,
  latestQuote,
  readOnly = false,
  mannequin = false,
}: Props) {
  const router = useRouter();
  const store = useEditorStore();
  const [ready, setReady] = useState(false);
  const viewerApi = useRef<ViewerApi | null>(null);

  const [quote, setQuote] = useState<QuoteForm>(() => ({
    region: latestQuote?.region || "Braços",
    dimensions: latestQuote?.dimensions || "",
    style: latestQuote?.style || Object.keys(settings.styles)[0] || "Fine line",
    complexity: latestQuote?.complexity || "media",
    hours: latestQuote?.hours ?? 2,
    sessions: latestQuote?.sessions ?? 1,
    notes: latestQuote?.notes || "",
    validUntil: latestQuote?.validUntil || defaultValidUntil,
  }));
  const [finalOverride, setFinalOverride] = useState<string>(
    latestQuote && Math.abs(latestQuote.finalPrice - latestQuote.computedPrice) > 0.001
      ? String(latestQuote.finalPrice)
      : "",
  );
  const [share, setShare] = useState<{ id: string; url: string; status: string } | null>(
    latestQuote && latestQuote.status !== "REVOKED"
      ? { id: latestQuote.id, url: latestQuote.url, status: latestQuote.status }
      : null,
  );
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [copied, setCopied] = useState(false);
  const [activeRegion, setActiveRegion] = useState<string | null>(null);
  const [tab, setTab] = useState<"corpo" | "desenhos" | "orcamento">("corpo");
  const [starterCat, setStarterCat] = useState("Todos");

  useEffect(() => {
    useEditorStore.getState().init({
      projectId: project.id,
      name: project.name,
      clientId: project.clientId,
      body: normalizeBody(project.body),
      tattoos: project.tattoos,
    });
    setReady(true);
  }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const starterCats = useMemo(
    () => ["Todos", ...Array.from(new Set(starterAssets.map((a) => a.category)))],
    [starterAssets],
  );
  const starterFiltered = useMemo(
    () => (starterCat === "Todos" ? starterAssets : starterAssets.filter((a) => a.category === starterCat)),
    [starterAssets, starterCat],
  );

  const styleKeys = useMemo(() => {
    const keys = Object.keys(settings.styles);
    if (quote.style && !keys.includes(quote.style)) keys.push(quote.style);
    return keys;
  }, [settings.styles, quote.style]);
  const regionKeys = useMemo(() => {
    const keys = Object.keys(settings.regions);
    if (quote.region && !keys.includes(quote.region)) keys.push(quote.region);
    return keys;
  }, [settings.regions, quote.region]);

  const hoursNum = Number.isFinite(Number(quote.hours)) ? Number(quote.hours) : 0;
  const factors = quoteFactors(settings, quote.complexity, quote.style, quote.region);
  const computed = computePrice({
    hours: hoursNum,
    hourlyRate: settings.hourlyRate,
    minPrice: settings.minPrice,
    ...factors,
  });
  const overrideNum = Number(finalOverride);
  const hasOverride = finalOverride.trim() !== "" && Number.isFinite(overrideNum) && overrideNum > 0;
  const finalPrice = hasOverride ? roundMoney(overrideNum) : computed;

  if (!ready) {
    return <div className="card px-6 py-20 text-center text-sm text-muted">Carregando editor...</div>;
  }

  const body = store.body;
  const tattoos = store.tattoos;
  const selected = tattoos.find((t) => t.id === store.selectedId) ?? null;
  const armed = store.armedAsset;

  function setBodyPatch(patch: Partial<BodyParams>) {
    store.setBody(patch);
  }

  function pickPreset(preset: Exclude<BodyPreset, "custom">) {
    store.setPreset(preset);
  }

  function pickArmed(asset: AssetLite) {
    store.armAsset(armed?.id === asset.id ? null : asset);
    setInfo("");
  }

  function handleBodyClick(anchor: AnchorInput) {
    const s = useEditorStore.getState();
    if (!s.armedAsset) {
      setInfo("Escolha um desenho na biblioteca e clique no corpo para aplicar.");
      return;
    }
    const ok = s.addTattoo(anchor, s.armedAsset);
    if (!ok) setInfo("Limite de 10 tatuagens por projeto atingido.");
    else setInfo(`"${s.armedAsset.name}" aplicada. Clique em outro ponto ou desarme o desenho.`);
  }

  function focusRegion(id: string) {
    const region = REGION_VIEWS.find((r) => r.id === id);
    viewerApi.current?.setRegion(id);
    setActiveRegion(id);
    if (region) setQuote((q) => ({ ...q, region: region.quoteRegion ?? region.label }));
  }

  function selectTattoo(id: string) {
    store.select(id);
    const t = useEditorStore.getState().tattoos.find((item) => item.id === id);
    if (!t) return;
    const focus: TattooFocus = {
      faceIndex: t.faceIndex,
      baryU: t.baryU,
      baryV: t.baryV,
      baryW: t.baryW,
      widthCm: t.widthCm,
      heightCm: t.heightCm,
    };
    viewerApi.current?.focusTattoo(focus);
  }

  function exportPng(transparent = false) {
    const url = viewerApi.current?.exportPng({ width: 2048, transparent });
    if (!url) {
      setError("Não foi possível exportar a imagem.");
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = `inkflow-${slugify(store.name)}${transparent ? "-sem-fundo" : ""}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function saveProject(): Promise<boolean> {
    if (readOnly) {
      setInfo("Conta de demonstração: as alterações não são salvas.");
      return false;
    }
    setSaving(true);
    setError("");
    setInfo("");
    try {
      const s = useEditorStore.getState();
      const res = await fetch(`/api/projects/${s.projectId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: s.name.trim() || project.name,
          clientId: s.clientId,
          body: s.body,
          tattoos: s.tattoos.map((t) => ({
            id: t.id,
            assetId: t.assetId,
            sortOrder: t.sortOrder,
            faceIndex: t.faceIndex,
            baryU: t.baryU,
            baryV: t.baryV,
            baryW: t.baryW,
            widthCm: t.widthCm,
            heightCm: t.heightCm,
            rotation: t.rotation,
            tilt: t.tilt,
            opacity: t.opacity,
            visible: t.visible,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível salvar o projeto.");
      useEditorStore.getState().markSaved();
      setInfo("Projeto salvo.");
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível salvar o projeto.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function generateLink() {
    if (readOnly) {
      setError("Conta de demonstração: não é possível gerar links.");
      return;
    }
    setGenerating(true);
    setError("");
    setInfo("");
    try {
      const saved = await saveProject();
      if (!saved) return;
      const s = useEditorStore.getState();
      const res = await fetch(`/api/projects/${s.projectId}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quote: {
            ...quote,
            hours: hoursNum,
            sessions: Number(quote.sessions) || 1,
            finalPrice: hasOverride ? finalPrice : null,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível gerar o link.");
      setShare({ id: data.quote.id, url: data.quote.url, status: data.quote.status });
      setInfo("Link gerado com uma cópia fixa do projeto.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível gerar o link.");
    } finally {
      setGenerating(false);
    }
  }

  async function deleteProject() {
    if (readOnly) return;
    if (!window.confirm("Excluir este projeto e seus orçamentos? Esta ação não pode ser desfeita.")) return;
    const res = await fetch(`/api/projects/${project.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/app/projects");
      router.refresh();
    } else {
      setError("Não foi possível excluir o projeto.");
    }
  }

  async function copyLink() {
    if (!share) return;
    try {
      await navigator.clipboard.writeText(share.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Não foi possível copiar. Selecione o link manualmente.");
    }
  }

  const selectedClient = clients.find((c) => c.id === store.clientId);
  const waMessage = `Olá, ${selectedClient?.name || "tudo bem"}! Segue a proposta de ${store.name} feita no estúdio ${studioName}: ${share?.url ?? ""}\n\nÉ só abrir o link, girar o corpo e aprovar por lá.`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link href="/app/projects" className="btn-ghost shrink-0 px-2" aria-label="Voltar para projetos">
            ←
          </Link>
          <div className="min-w-0 flex-1">
            <input
              aria-label="Nome do projeto"
              value={store.name}
              onChange={(e) => store.setName(e.target.value)}
              className="w-full border-0 bg-transparent p-0 font-display text-2xl text-cream outline-none placeholder:text-muted sm:text-3xl"
              placeholder="Nome do projeto"
              maxLength={100}
            />
            <p className="mt-0.5 truncate text-xs text-muted">
              {project.clientName ? `Cliente: ${project.clientName}` : "Sem cliente definido"}
              {store.dirty ? " · alterações não salvas" : " · tudo salvo"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportPng(false)} className="btn text-xs sm:text-sm">
            Exportar PNG
          </button>
          <button
            type="button"
            onClick={() => exportPng(true)}
            className="btn-ghost px-2 text-xs text-muted hover:text-cream sm:text-sm"
            title="PNG em alta resolução com fundo transparente (só corpo e tatuagem)"
          >
            PNG sem fundo
          </button>
          <button type="button" onClick={() => saveProject()} disabled={saving || readOnly} className="btn text-xs sm:text-sm">
            {saving ? "Salvando..." : "Salvar projeto"}
          </button>
          {!readOnly && (
            <button type="button" onClick={deleteProject} className="btn-ghost hidden text-xs text-muted hover:text-red-300 sm:inline-flex">
              Excluir
            </button>
          )}
        </div>
      </div>

      {readOnly && (
        <div role="status" className="rounded-xl border border-line bg-panel2 px-4 py-2.5 text-sm text-muted">
          Conta de demonstração: você pode explorar o editor, mas as alterações não são salvas.
        </div>
      )}

      {(error || info) && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-sm ${
            error ? "border-red-500/30 bg-red-500/10 text-red-300" : "border-copper/30 bg-copper/10 text-copper"
          }`}
        >
          {error || info}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[292px_minmax(0,1fr)_352px]">
        {/* Coluna esquerda: corpo */}
        <div className={`order-2 space-y-4 xl:order-1 ${tab === "corpo" ? "" : "hidden xl:block"}`}>
          <section className="card p-4">
            <h2 className="font-display text-lg text-cream">Corpo</h2>
            <div className="mt-3">
              <p className="label">Modelo</p>
              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-panel2 p-1">
                {(["female", "male"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() =>
                      setBodyPatch({
                        gender: g,
                        preset: g === "male" ? "atletico" : "modelo",
                        mass: g === "male" ? 0.3 : 0.18,
                        muscle: g === "male" ? 0.82 : 0.48,
                        heightCm: g === "male" ? 175 : 165,
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${
                      body.gender === g ? "bg-copper/20 font-medium text-copper" : "text-muted hover:text-cream"
                    }`}
                  >
                    {g === "female" ? "Feminino" : "Masculino"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="label">Tom de pele</p>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES.map((tone) => (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => setBodyPatch({ skinTone: tone.id })}
                    aria-label={`Tom de pele ${tone.label}`}
                    aria-pressed={body.skinTone === tone.id}
                    title={tone.label}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      body.skinTone === tone.id
                        ? "border-copper ring-2 ring-copper/30"
                        : "border-line hover:border-line2"
                    }`}
                    style={{ backgroundColor: tone.hex }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                {SKIN_TONES.find((t) => t.id === body.skinTone)?.label ?? "Clara"}
              </p>
            </div>

            <div className="mt-4">
              <p className="label">Tipo de corpo</p>
              <div className="grid grid-cols-3 gap-1.5">
                {(Object.keys(BODY_PRESETS) as Exclude<BodyPreset, "custom">[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => pickPreset(key)}
                    className={`rounded-xl border px-2 py-2 text-xs transition ${
                      body.preset === key
                        ? "border-copper/60 bg-copper/15 font-medium text-copper"
                        : "border-line bg-panel2 text-muted hover:text-cream"
                    }`}
                  >
                    {BODY_PRESETS[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="mass" className="label mb-0">
                    Massa corporal
                  </label>
                  <span className="text-xs text-muted tabular-nums">{Math.round(body.mass * 100)}%</span>
                </div>
                <input
                  id="mass"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={body.mass}
                  onChange={(e) => setBodyPatch({ mass: Number(e.target.value), preset: "custom" })}
                  className="input-range mt-2.5"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="muscle" className="label mb-0">
                    Musculatura
                  </label>
                  <span className="text-xs text-muted tabular-nums">{Math.round(body.muscle * 100)}%</span>
                </div>
                <input
                  id="muscle"
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={body.muscle}
                  onChange={(e) => setBodyPatch({ muscle: Number(e.target.value), preset: "custom" })}
                  className="input-range mt-2.5"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="height" className="label mb-0">
                    Altura
                  </label>
                  <span className="text-xs text-muted tabular-nums">{Math.round(body.heightCm)} cm</span>
                </div>
                <input
                  id="height"
                  type="range"
                  min={HEIGHT_RANGE.min}
                  max={HEIGHT_RANGE.max}
                  step={1}
                  value={body.heightCm}
                  onChange={(e) => setBodyPatch({ heightCm: Number(e.target.value) })}
                  className="input-range mt-2.5"
                />
              </div>
              <p className="text-[11px] leading-relaxed text-muted">
                Corpo 3D com pele realista, tom de pele, texturas e morphs de gênero, massa e musculatura. As tatuagens ficam presas à malha e acompanham cada mudança.
              </p>
            </div>
          </section>

          <section className="card p-4">
            <h2 className="font-display text-lg text-cream">Regiões · Câmera</h2>
            <p className="mt-0.5 text-[11px] text-muted">Atalhos de câmera com lado direito e esquerdo</p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {REGION_VIEWS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => focusRegion(r.id)}
                  className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                    activeRegion === r.id
                      ? "border-copper/60 bg-copper/10 text-copper"
                      : "border-line bg-panel2 text-muted hover:border-line2 hover:text-cream"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Centro: viewer (fixo no topo no celular) */}
        <div className="sticky top-[76px] z-20 order-1 -mx-4 bg-base px-4 pt-2 xl:static xl:order-2 xl:mx-0 xl:bg-transparent xl:p-0">
          <div className="relative h-[44vh] min-h-[280px] max-h-[400px] overflow-hidden rounded-2xl border border-line bg-[#e3ddd3] sm:h-[52vh] sm:min-h-[340px] xl:sticky xl:top-6 xl:h-[calc(100vh-150px)] xl:min-h-[600px] xl:max-h-none" style={{ boxShadow: "inset 0 0 90px rgba(40,30,20,0.08)" }}>
            <BodyViewer
              body={body}
              tattoos={tattoos}
              placementEnabled={!!armed}
              selectedId={store.selectedId}
              onBodyClick={handleBodyClick}
              apiRef={viewerApi}
              mannequin={mannequin}
              className="h-full w-full"
            />

            <div className="pointer-events-none absolute left-3 top-3 right-3 flex flex-wrap items-start justify-between gap-2">
              {armed ? (
                <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-copper/50 bg-base/85 py-1.5 pl-3 pr-1.5 text-xs text-copper backdrop-blur">
                  <span className="max-w-44 truncate">Clique no corpo para aplicar “{armed.name}”</span>
                  <button
                    type="button"
                    onClick={() => store.armAsset(null)}
                    aria-label="Desarmar desenho"
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-copper/20 text-copper"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="rounded-full border border-line bg-base/75 px-3 py-1.5 text-[11px] text-muted backdrop-blur">
                  Arraste para girar · role ou use 2 dedos para zoom
                </div>
              )}
            </div>

            <div className="absolute bottom-3 right-3 flex items-center gap-2">
              <span className="pointer-events-none hidden rounded-full border border-line bg-base/70 px-3 py-1.5 text-[11px] text-muted sm:inline">
                Modelo em escala real · tatuagens em cm
              </span>
              <button
                type="button"
                onClick={() => viewerApi.current?.resetCamera()}
                className="rounded-full border border-line bg-base/85 px-3 py-1.5 text-xs text-cream backdrop-blur transition hover:border-copper/50"
              >
                Resetar câmera
              </button>
            </div>

            {tattoos.length === 0 && !armed && (
              <div className="pointer-events-none absolute bottom-14 left-1/2 w-[min(320px,84%)] -translate-x-1/2 rounded-2xl border border-line bg-base/80 px-4 py-3 text-center text-xs leading-relaxed text-muted backdrop-blur">
                Escolha um desenho na biblioteca (coluna ao lado) e clique no corpo para ver a tatuagem acompanhar a curva.
              </div>
            )}
          </div>
          <div className="mt-2 flex gap-1.5 rounded-xl border border-line bg-panel p-1 xl:hidden">
            {([["corpo", "Corpo"], ["desenhos", "Desenhos"], ["orcamento", "Orçamento"]] as const).map(
              ([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex-1 rounded-lg px-2 py-1.5 text-xs transition ${
                    tab === key ? "bg-copper/20 font-medium text-copper" : "text-muted"
                  }`}
                >
                  {label}
                </button>
              ),
            )}
          </div>
        </div>

        {/* Coluna direita: desenhos, camadas, ajustes, orçamento */}
        <div className={`order-3 space-y-4 xl:order-3 ${tab === "corpo" ? "hidden xl:block" : ""}`}>
          <section className={`card p-4 ${tab === "desenhos" ? "" : "hidden xl:block"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg text-cream">Desenhos</h2>
              <Link href="/app/library" className="text-xs text-copper hover:underline">
                Biblioteca →
              </Link>
            </div>
            {assets.length === 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Sua biblioteca está vazia.{" "}
                <Link href="/app/library" className="text-copper underline">
                  Envie um PNG transparente
                </Link>{" "}
                ou use um modelo pronto abaixo.
              </p>
            ) : (
              <>
                <p className="mt-0.5 text-[11px] text-muted">Escolha um desenho e clique no corpo.</p>
                <div className="mt-3 grid max-h-52 grid-cols-4 gap-2 overflow-y-auto pr-1">
                  {assets.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => pickArmed(a)}
                      title={a.name}
                      aria-pressed={armed?.id === a.id}
                      className={`flex aspect-square flex-col items-center justify-center rounded-xl border p-1.5 transition ${
                        armed?.id === a.id
                          ? "border-copper bg-copper/15"
                          : "border-line bg-[#f3eee6] hover:border-line2"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={a.url ?? `/api/assets/${a.id}/file`}
                        alt={a.name}
                        className="max-h-14 max-w-full object-contain"
                        loading="lazy"
                      />
                      <span className="mt-1 w-full truncate text-center text-[10px] text-muted">{a.name}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {starterAssets.length > 0 && (
              <div className="mt-4 border-t border-line pt-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm text-cream">Modelos prontos</h3>
                  <span className="text-[10px] text-muted">{starterAssets.length} artes · CC0</span>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  Escolha um modelo e clique no corpo. Ao salvar o projeto, ele entra na sua biblioteca.
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {starterCats.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStarterCat(c)}
                      className={`rounded-full border px-2 py-0.5 text-[10px] transition ${
                        starterCat === c
                          ? "border-copper/60 bg-copper/15 text-copper"
                          : "border-line bg-panel text-muted hover:text-cream"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <div className="mt-2 grid max-h-60 grid-cols-4 gap-2 overflow-y-auto pr-1">
                  {starterFiltered.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => pickArmed(a)}
                      title={a.name}
                      aria-pressed={armed?.id === a.id}
                      className={`flex aspect-square flex-col items-center justify-center rounded-xl border p-1.5 transition ${
                        armed?.id === a.id
                          ? "border-copper bg-copper/15"
                          : "border-line bg-[#f3eee6] hover:border-line2"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={a.url ?? `/api/assets/${a.id}/file`}
                        alt={a.name}
                        className="max-h-14 max-w-full object-contain"
                        loading="lazy"
                      />
                      <span className="mt-1 w-full truncate text-center text-[10px] text-muted">{a.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className={`card p-4 ${tab === "desenhos" ? "" : "hidden xl:block"}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg text-cream">Camadas</h2>
              <span className="text-[11px] text-muted tabular-nums">{tattoos.length}/{Math.max(10, tattoos.length)}</span>
            </div>
            {tattoos.length === 0 ? (
              <p className="mt-2 text-xs text-muted">Nenhuma tatuagem aplicada ainda.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {[...tattoos]
                  .sort((a, b) => b.sortOrder - a.sortOrder)
                  .map((t) => (
                    <li key={t.id}>
                      <div
                        className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
                          store.selectedId === t.id ? "border-copper/60 bg-copper/10" : "border-line bg-panel2/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectTattoo(t.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={t.assetUrl}
                            alt=""
                            className="h-8 w-8 shrink-0 rounded-lg bg-[#f3eee6] object-contain p-0.5"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-medium text-cream">{t.assetName}</span>
                            <span className="block text-[10px] text-muted tabular-nums">
                              {formatCm(t.widthCm)} × {formatCm(t.heightCm)}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => store.updateTattoo(t.id, { visible: !t.visible })}
                          aria-label={t.visible ? "Ocultar tatuagem" : "Mostrar tatuagem"}
                          title={t.visible ? "Ocultar" : "Mostrar"}
                          className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs transition hover:bg-panel2 ${
                            t.visible ? "text-cream" : "text-muted/50"
                          }`}
                        >
                          {t.visible ? "◉" : "○"}
                        </button>
                        <button
                          type="button"
                          onClick={() => store.select(t.id)}
                          className="sr-only"
                        >
                          Selecionar
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </section>

          <section className={`card p-4 ${tab === "desenhos" ? "" : "hidden xl:block"}`}>
            <h2 className="font-display text-lg text-cream">Ajustes</h2>
            {!selected ? (
              <p className="mt-2 text-xs text-muted">Selecione uma camada acima ou aplique um desenho no corpo.</p>
            ) : (
              <div className="mt-3 space-y-3.5">
                <p className="truncate text-sm font-medium text-cream">{selected.assetName}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="tattoo-width" className="label">
                      Largura (cm)
                    </label>
                    <input
                      id="tattoo-width"
                      type="number"
                      min={1}
                      max={60}
                      step={0.5}
                      value={selected.widthCm}
                      onChange={(e) =>
                        store.updateTattoo(selected.id, {
                          widthCm: Math.min(60, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="tattoo-height" className="label">
                      Altura (cm)
                    </label>
                    <input
                      id="tattoo-height"
                      type="number"
                      min={1}
                      max={60}
                      step={0.5}
                      value={selected.heightCm}
                      onChange={(e) =>
                        store.updateTattoo(selected.id, {
                          heightCm: Math.min(60, Math.max(1, Number(e.target.value) || 1)),
                        })
                      }
                      className="field"
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="tattoo-rotation" className="label mb-0">
                      Rotação
                    </label>
                    <span className="text-xs text-muted tabular-nums">{Math.round(selected.rotation)}°</span>
                  </div>
                  <input
                    id="tattoo-rotation"
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={selected.rotation}
                    onChange={(e) => store.updateTattoo(selected.id, { rotation: Number(e.target.value) })}
                    className="input-range mt-2"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="tattoo-tilt" className="label mb-0">
                      Inclinação
                    </label>
                    <span className="text-xs text-muted tabular-nums">{Math.round(selected.tilt)}°</span>
                  </div>
                  <input
                    id="tattoo-tilt"
                    type="range"
                    min={-60}
                    max={60}
                    step={1}
                    value={selected.tilt}
                    onChange={(e) => store.updateTattoo(selected.id, { tilt: Number(e.target.value) })}
                    className="input-range mt-2"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="tattoo-opacity" className="label mb-0">
                      Opacidade
                    </label>
                    <span className="text-xs text-muted tabular-nums">{Math.round(selected.opacity * 100)}%</span>
                  </div>
                  <input
                    id="tattoo-opacity"
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.01}
                    value={selected.opacity}
                    onChange={(e) => store.updateTattoo(selected.id, { opacity: Number(e.target.value) })}
                    className="input-range mt-2"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const ok = store.duplicateTattoo(selected.id);
                      if (!ok) setInfo("Limite de 10 tatuagens por projeto atingido.");
                    }}
                    className="btn px-2.5 py-1.5 text-xs"
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => store.updateTattoo(selected.id, { visible: !selected.visible })}
                    className="btn px-2.5 py-1.5 text-xs"
                  >
                    {selected.visible ? "Ocultar" : "Mostrar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => store.moveLayer(selected.id, 1)}
                    className="btn px-2.5 py-1.5 text-xs"
                    title="Trazer para frente"
                  >
                    ↑ Camada
                  </button>
                  <button
                    type="button"
                    onClick={() => store.moveLayer(selected.id, -1)}
                    className="btn px-2.5 py-1.5 text-xs"
                    title="Enviar para trás"
                  >
                    ↓ Camada
                  </button>
                  <button
                    type="button"
                    onClick={() => store.removeTattoo(selected.id)}
                    className="btn-danger px-2.5 py-1.5 text-xs"
                  >
                    Excluir
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted">
                  A âncora fica presa à malha. Ao mudar corpo ou altura, o decalque é regenerado e o tamanho em cm é mantido.
                </p>
              </div>
            )}
          </section>

          <section className={`card p-4 sm:p-5 ${tab === "orcamento" ? "" : "hidden xl:block"}`}>
            <h2 className="font-display text-lg text-cream">Orçamento</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="quote-client" className="label">
                  Cliente
                </label>
                <select
                  id="quote-client"
                  value={store.clientId ?? ""}
                  onChange={(e) => store.setClientId(e.target.value || null)}
                  className="field"
                >
                  <option value="">Sem cliente</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quote-region" className="label">
                    Região
                  </label>
                  <select
                    id="quote-region"
                    value={quote.region}
                    onChange={(e) => setQuote((q) => ({ ...q, region: e.target.value }))}
                    className="field"
                  >
                    {regionKeys.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="quote-style" className="label">
                    Estilo
                  </label>
                  <select
                    id="quote-style"
                    value={quote.style}
                    onChange={(e) => setQuote((q) => ({ ...q, style: e.target.value }))}
                    className="field"
                  >
                    {styleKeys.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="quote-dimensions" className="label mb-0">
                    Dimensões aproximadas
                  </label>
                  {selected && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuote((q) => ({ ...q, dimensions: `${selected.widthCm} × ${selected.heightCm} cm` }))
                      }
                      className="text-[11px] text-copper hover:underline"
                    >
                      Usar do desenho
                    </button>
                  )}
                </div>
                <input
                  id="quote-dimensions"
                  value={quote.dimensions}
                  onChange={(e) => setQuote((q) => ({ ...q, dimensions: e.target.value }))}
                  className="field mt-1.5"
                  placeholder="Ex.: 14 × 10 cm"
                  maxLength={100}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quote-complexity" className="label">
                    Complexidade
                  </label>
                  <select
                    id="quote-complexity"
                    value={quote.complexity}
                    onChange={(e) => setQuote((q) => ({ ...q, complexity: e.target.value }))}
                    className="field"
                  >
                    {["baixa", "media", "alta"].map((c) => (
                      <option key={c} value={c}>
                        {COMPLEXITY_LABELS[c]} (×{factorsForLabel(settings, c)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="quote-sessions" className="label">
                    Sessões
                  </label>
                  <input
                    id="quote-sessions"
                    type="number"
                    min={1}
                    max={50}
                    step={1}
                    value={quote.sessions}
                    onChange={(e) => setQuote((q) => ({ ...q, sessions: Math.max(1, Math.round(Number(e.target.value) || 1)) }))}
                    className="field"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="quote-hours" className="label">
                    Horas estimadas
                  </label>
                  <input
                    id="quote-hours"
                    type="number"
                    min={0.25}
                    max={200}
                    step={0.25}
                    value={quote.hours}
                    onChange={(e) => setQuote((q) => ({ ...q, hours: Number(e.target.value) || 0 }))}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="quote-valid" className="label">
                    Validade
                  </label>
                  <input
                    id="quote-valid"
                    type="date"
                    value={quote.validUntil}
                    onChange={(e) => setQuote((q) => ({ ...q, validUntil: e.target.value }))}
                    className="field"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="quote-notes" className="label">
                  Observações
                </label>
                <textarea
                  id="quote-notes"
                  value={quote.notes}
                  onChange={(e) => setQuote((q) => ({ ...q, notes: e.target.value }))}
                  className="field min-h-20 resize-y"
                  placeholder="O que está incluso, sinal, cuidados, próximos passos..."
                  maxLength={2000}
                />
              </div>

              <div className="rounded-xl border border-line bg-panel2/60 p-3.5">
                <div className="space-y-1 text-xs text-muted">
                  <div className="flex justify-between">
                    <span>
                      {hoursNum}h × {brl(settings.hourlyRate)}/h
                    </span>
                    <span className="tabular-nums">{brl(hoursNum * settings.hourlyRate)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Complexidade ×{factors.complexityFactor} · Estilo ×{factors.styleFactor} · Região ×
                      {factors.regionFactor}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mínimo do estúdio</span>
                    <span className="tabular-nums">{brl(settings.minPrice)}</span>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2.5">
                  <span className="text-xs text-muted">Valor calculado</span>
                  <span className="text-sm text-cream tabular-nums">{brl(computed)}</span>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="quote-final" className="label mb-0">
                      Valor final (editável)
                    </label>
                    {hasOverride && (
                      <button
                        type="button"
                        onClick={() => setFinalOverride("")}
                        className="text-[11px] text-copper hover:underline"
                      >
                        Restaurar cálculo
                      </button>
                    )}
                  </div>
                  <input
                    id="quote-final"
                    type="number"
                    min={1}
                    step="0.01"
                    value={hasOverride ? finalOverride : String(computed)}
                    onChange={(e) => setFinalOverride(e.target.value)}
                    className="field mt-1.5 font-display text-lg text-copper"
                  />
                </div>
              </div>

              <button type="button" onClick={generateLink} disabled={generating || saving || readOnly} className="btn-primary w-full">
                {generating ? "Gerando link..." : share ? "Atualizar link com o estado atual" : "Salvar e gerar link do cliente"}
              </button>
              <button type="button" onClick={() => saveProject()} disabled={saving || readOnly} className="btn w-full">
                {saving ? "Salvando..." : "Salvar projeto"}
              </button>
              <p className="text-[11px] leading-relaxed text-muted">
                O link do cliente guarda uma cópia fixa da proposta (corpo, posições, preço e textos). Salvar o
                projeto depois não altera um link já enviado.
              </p>
            </div>
          </section>

          {(share || latestQuote) && (
            <section className={`card border-copper/30 p-4 sm:p-5 ${tab === "orcamento" ? "" : "hidden xl:block"}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg text-cream">Link do cliente</h2>
                <StatusPill status={share?.status ?? latestQuote?.status ?? "SENT"} />
              </div>
              {share ? (
                <>
                  <input
                    readOnly
                    value={share.url}
                    aria-label="Link público gerado"
                    onFocus={(e) => e.currentTarget.select()}
                    className="field mt-3 text-xs"
                  />
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button type="button" onClick={copyLink} className="btn text-xs">
                      {copied ? "Copiado!" : "Copiar link"}
                    </button>
                    <a href={share.url} target="_blank" rel="noreferrer" className="btn text-xs">
                      Abrir link
                    </a>
                    <a
                      href={
                        selectedClient?.whatsapp
                          ? whatsappLink(selectedClient.whatsapp, waMessage)
                          : `https://wa.me/?text=${encodeURIComponent(waMessage)}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary col-span-2 text-xs"
                    >
                      Enviar no WhatsApp
                    </a>
                  </div>
                  <Link href={`/app/quotes/${share.id}`} className="mt-3 inline-block text-xs text-copper hover:underline">
                    Ver orçamento, regenerar ou revogar link →
                  </Link>
                </>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  O último link foi revogado. Clique em “Salvar e gerar link do cliente” para criar um novo.
                </p>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Timeline (camadas em linha, estilo After Effects) */}
      <section className="card px-3 py-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[16px] text-cream">Linha do tempo</h2>
          <span className="text-[11px] text-muted tabular-nums">{tattoos.length}/{Math.max(10, tattoos.length)}</span>
        </div>
        {tattoos.length === 0 ? (
          <p className="mt-2 text-xs text-muted">Nenhuma tatuagem na composição. Escolha um desenho e clique no corpo.</p>
        ) : (
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
            {[...tattoos]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((t) => (
                <div
                  key={t.id}
                  className={`flex min-w-[150px] items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
                    store.selectedId === t.id ? "border-copper/60 bg-copper/10" : "border-line bg-panel2/60"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectTattoo(t.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={t.assetUrl}
                      alt=""
                      className="h-9 w-9 shrink-0 rounded-lg bg-[#f3eee6] object-contain p-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-cream">{t.assetName}</span>
                      <span className="block text-[10px] text-muted tabular-nums">
                        {formatCm(t.widthCm)} × {formatCm(t.heightCm)}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => store.updateTattoo(t.id, { visible: !t.visible })}
                      className="text-[11px] text-muted hover:text-cream"
                      title="Visibilidade"
                    >
                      {t.visible ? "◉" : "○"}
                    </button>
                    <button
                      type="button"
                      onClick={() => store.moveLayer(t.id, 1)}
                      className="text-[11px] text-muted hover:text-cream"
                      title="Trazer para frente"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => store.moveLayer(t.id, -1)}
                      className="text-[11px] text-muted hover:text-cream"
                      title="Enviar para trás"
                    >
                      ↓
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}
      </section>
    </div>
  );
}

function factorsForLabel(settings: PriceSettingsData, complexity: string): number {
  return settings.complexity[complexity] ?? 1;
}
