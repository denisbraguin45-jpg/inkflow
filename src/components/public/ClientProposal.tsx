"use client";

import { useMemo, useRef, useState } from "react";
import BodyViewer, { type TattooFocus, type ViewerApi } from "@/components/viewer/BodyViewer";
import { brl, formatCm, whatsappLink } from "@/lib/format";
import type { QuoteSnapshot } from "@/lib/types";

function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || "—";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(d);
}

export default function ClientProposal({
  snapshot,
  token,
  initialStatus,
  initialMessage,
  demo = false,
  showcaseIds = null,
}: {
  snapshot: QuoteSnapshot;
  token: string;
  initialStatus: string;
  initialMessage: string;
  demo?: boolean;
  /** Na demonstração, só as artes em destaque viram atalhos de câmera (como na abertura do site). */
  showcaseIds?: string[] | null;
}) {
  const apiRef = useRef<ViewerApi | null>(null);
  const [status, setStatus] = useState(initialStatus);
  const [changeMessage, setChangeMessage] = useState(initialMessage);
  const [showChange, setShowChange] = useState(false);
  const [changeText, setChangeText] = useState(initialStatus === "CHANGE_REQUESTED" ? initialMessage : "");
  const [busy, setBusy] = useState<"" | "approve" | "change">("");
  const [error, setError] = useState("");

  const q = snapshot.quote;
  const firstName = snapshot.client.name.split(" ")[0] || "Cliente";

  const tattoosForViewer = useMemo(
    () =>
      snapshot.tattoos.map((t) => ({
        id: t.id,
        assetName: t.assetName,
        assetUrl: t.assetUrl,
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
    [snapshot.tattoos],
  );

  const focusList = useMemo(
    () =>
      tattoosForViewer
        .filter((t) => t.visible)
        .map((t) => ({
          id: t.id,
          name: t.assetName,
          focus: {
            faceIndex: t.faceIndex,
            baryU: t.baryU,
            baryV: t.baryV,
            baryW: t.baryW,
            widthCm: t.widthCm,
            heightCm: t.heightCm,
          } satisfies TattooFocus,
        })),
    [tattoosForViewer],
  );
  const chips = useMemo(
    () => (showcaseIds ? focusList.filter((item) => showcaseIds.includes(item.id)) : focusList),
    [focusList, showcaseIds],
  );
  // A demonstração abre no corpo inteiro, igual à boneca da página inicial.
  const initialFocus: TattooFocus | null = showcaseIds ? null : (focusList[0]?.focus ?? null);

  const waHref = snapshot.studio.whatsapp
    ? whatsappLink(
        snapshot.studio.whatsapp,
        `Olá! Vi a proposta de ${snapshot.projectName} no INKFLOW e quero combinar os próximos passos.`,
      )
    : "";

  async function post(action: "approve" | "request_change", message?: string) {
    setBusy(action === "approve" ? "approve" : "change");
    setError("");
    try {
      const res = await fetch(`/api/public/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível enviar sua resposta.");
      if (action === "approve") {
        setStatus("APPROVED");
        setShowChange(false);
      } else {
        setStatus("CHANGE_REQUESTED");
        setChangeMessage(String(message ?? ""));
        setShowChange(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar sua resposta.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pb-2 pt-5 sm:px-6">
        <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.3em] text-cream">
          <span className="inline-block h-2 w-2 rounded-full bg-copper" />
          INKFLOW
        </span>
        <span className="truncate text-xs text-muted">Proposta de {snapshot.studio.name}</span>
      </header>

      <main className="mx-auto grid max-w-6xl gap-5 px-4 pb-14 pt-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="lg:sticky lg:top-5 lg:self-start">
          <div className="card overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
              <div>
                <p className="font-display text-lg text-cream">Olá, {firstName}. Gire o corpo.</p>
                <p className="mt-0.5 text-xs text-muted">
                  Arraste com o dedo ou o mouse. Aproxime com dois dedos ou a roda do mouse.
                </p>
              </div>
            </div>
            <div className="relative h-[52vh] min-h-[360px] bg-[#e9e4dd] sm:h-[58vh] lg:h-[64vh]">
              <BodyViewer
                body={snapshot.body}
                tattoos={tattoosForViewer}
                apiRef={apiRef}
                initialFocus={initialFocus}
                mannequin={!!showcaseIds}
                className="h-full w-full"
              />
              {!showcaseIds && (
                <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => apiRef.current?.resetCamera()}
                    className="pointer-events-auto rounded-full border border-copper/50 bg-base/85 px-3 py-1.5 text-xs font-medium text-copper backdrop-blur transition hover:bg-base"
                  >
                    Corpo inteiro
                  </button>
                  {chips.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => apiRef.current?.focusTattoo(item.focus)}
                      className="pointer-events-auto max-w-48 truncate rounded-full border border-line bg-base/85 px-3 py-1.5 text-xs text-cream backdrop-blur transition hover:border-copper/50"
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-base/75 px-3 py-1.5 text-[11px] text-muted backdrop-blur">
                Simulação em 3D · {snapshot.body.gender === "male" ? "corpo masculino" : "corpo feminino"} ·{" "}
                {Math.round(snapshot.body.heightCm)} cm
              </div>
            </div>
            {showcaseIds && (
              <div className="flex flex-wrap gap-1.5 border-t border-line bg-panel px-3 py-3 sm:px-4">
                <button
                  type="button"
                  onClick={() => apiRef.current?.resetCamera()}
                  className="rounded-full border border-copper/50 bg-copper/10 px-3 py-1.5 text-[11px] font-medium text-copper transition hover:bg-copper/20"
                >
                  Corpo inteiro
                </button>
                {chips.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => apiRef.current?.focusTattoo(item.focus)}
                    className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-cream transition hover:border-copper/50"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          <div className="card p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-copper">Sua proposta</p>
            <h1 className="mt-2 font-display text-3xl leading-tight text-cream sm:text-4xl">{snapshot.projectName}</h1>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Valor total</p>
                <p className="mt-1 font-display text-4xl text-copper tabular-nums sm:text-5xl">{brl(q.price)}</p>
              </div>
              {q.validUntil && (
                <p className="text-xs text-muted">Proposta válida até {formatDate(q.validUntil)}</p>
              )}
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-4 text-sm">
              <Info label="Região" value={q.region || "—"} />
              <Info label="Dimensões aproximadas" value={q.dimensions || "—"} />
              <Info label="Estilo" value={q.style} />
              <Info label="Complexidade" value={q.complexityLabel} />
              <Info label="Tempo estimado" value={`${q.hours} h`} />
              <Info label="Sessões" value={q.sessions === 1 ? "1 sessão" : `${q.sessions} sessões`} />
            </dl>

            {snapshot.tattoos.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="label">Aplicações na simulação</p>
                <ul className="mt-1.5 space-y-1.5">
                  {snapshot.tattoos.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-cream">{t.assetName}</span>
                      <span className="shrink-0 text-xs text-muted tabular-nums">
                        {formatCm(t.widthCm)} × {formatCm(t.heightCm)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {q.notes && (
              <div className="mt-5 border-t border-line pt-4">
                <p className="label">Observações do estúdio</p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted">{q.notes}</p>
              </div>
            )}
          </div>

          <div className="card p-5 sm:p-6">
            {demo ? (
              <div className="rounded-xl border border-copper/30 bg-copper/10 px-4 py-3.5">
                <p className="font-medium text-copper">Esta é uma proposta de demonstração.</p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  O link é só para conhecer o simulador: aprovar ou pedir alteração aqui não envia nada.
                  Para receber uma proposta de verdade, fale com o estúdio.
                </p>
                {waHref && (
                  <a href={waHref} target="_blank" rel="noreferrer" className="btn-primary mt-3 w-full">
                    Falar no WhatsApp
                  </a>
                )}
              </div>
            ) : status === "REVOKED" ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                Este link não está mais disponível. Peça um novo link ao seu tatuador.
              </div>
            ) : status === "APPROVED" ? (
              <>
                <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3.5">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-sm text-emerald-300">
                    ✓
                  </span>
                  <div>
                    <p className="font-medium text-emerald-200">Proposta aprovada!</p>
                    <p className="mt-1 text-sm leading-relaxed text-emerald-100/80">
                      O estúdio {snapshot.studio.name} recebeu sua aprovação. Combine os próximos passos no WhatsApp.
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2.5">
                  {waHref && (
                    <a href={waHref} target="_blank" rel="noreferrer" className="btn-primary w-full">
                      Falar no WhatsApp
                    </a>
                  )}
                  {!showChange && (
                    <button type="button" onClick={() => setShowChange(true)} className="btn w-full">
                      Quero alterar algo
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                {status === "CHANGE_REQUESTED" && (
                  <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
                      Alteração solicitada
                    </p>
                    {changeMessage && (
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-cream">{changeMessage}</p>
                    )}
                    <p className="mt-2 text-xs text-amber-100/70">
                      O estúdio foi avisado. Você também pode aprovar ou complementar abaixo.
                    </p>
                  </div>
                )}
                <p className="font-display text-xl text-cream">O que você quer fazer?</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  Sem login e sem criar conta. Sua resposta aparece na hora no painel do estúdio.
                </p>
                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => post("approve")}
                    disabled={busy !== ""}
                    className="btn-primary w-full py-2.5"
                  >
                    {busy === "approve" ? "Enviando aprovação..." : "Aprovar orçamento"}
                  </button>
                  {!showChange && (
                    <button
                      type="button"
                      onClick={() => setShowChange(true)}
                      className="btn w-full"
                      disabled={busy !== ""}
                    >
                      Solicitar alteração
                    </button>
                  )}
                  {waHref && (
                    <a href={waHref} target="_blank" rel="noreferrer" className="btn w-full">
                      Falar no WhatsApp
                    </a>
                  )}
                </div>
              </>
            )}

            {showChange && !demo && status !== "REVOKED" && (
              <form
                className="mt-4 space-y-2.5 border-t border-line pt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!changeText.trim()) {
                    setError("Escreva o que você quer alterar.");
                    return;
                  }
                  post("request_change", changeText.trim());
                }}
              >
                <label htmlFor="change-message" className="label">
                  O que você quer alterar?
                </label>
                <textarea
                  id="change-message"
                  value={changeText}
                  onChange={(e) => setChangeText(e.target.value)}
                  className="field min-h-24 resize-y"
                  placeholder="Ex.: prefiro a flor 2 cm maior e um pouco mais para o lado de fora do antebraço."
                  maxLength={1500}
                />
                <div className="flex gap-2">
                  <button type="submit" disabled={busy !== ""} className="btn-primary flex-1">
                    {busy === "change" ? "Enviando..." : "Enviar alteração"}
                  </button>
                  <button type="button" onClick={() => setShowChange(false)} className="btn">
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {error && (
              <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            )}
          </div>

          <p className="px-1 text-center text-[11px] leading-relaxed text-muted">
            Proposta enviada por {snapshot.studio.name} · Simulação e orçamento feitos com INKFLOW. Esta página não
            precisa de conta e não mostra seus dados para terceiros.
          </p>
        </section>
      </main>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-0.5 text-cream">{value}</dd>
    </div>
  );
}
