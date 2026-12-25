"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { PriceSettingsData } from "@/lib/pricing";

export default function SettingsForm({
  studioName,
  whatsapp,
  settings,
  readOnly = false,
}: {
  studioName: string;
  whatsapp: string;
  settings: PriceSettingsData;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(studioName);
  const [phone, setPhone] = useState(whatsapp);
  const [hourlyRate, setHourlyRate] = useState(String(settings.hourlyRate));
  const [minPrice, setMinPrice] = useState(String(settings.minPrice));
  const [complexity, setComplexity] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(settings.complexity).map(([k, v]) => [k, String(v)])),
  );
  const [styles, setStyles] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(settings.styles).map(([k, v]) => [k, String(v)])),
  );
  const [regions, setRegions] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(settings.regions).map(([k, v]) => [k, String(v)])),
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const toNumbers = (r: Record<string, string>) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)]));
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          whatsapp: phone,
          hourlyRate: Number(hourlyRate),
          minPrice: Number(minPrice),
          complexity: toNumbers(complexity),
          styles: toNumbers(styles),
          regions: toNumbers(regions),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível salvar.");
      setMessage("Configurações salvas.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  const complexityLabels: Record<string, string> = { baixa: "Complexidade baixa", media: "Complexidade média", alta: "Complexidade alta" };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl text-cream">Estúdio</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="studio-name" className="label">
              Nome do estúdio
            </label>
            <input id="studio-name" required value={name} onChange={(e) => setName(e.target.value)} className="field" maxLength={100} />
          </div>
          <div>
            <label htmlFor="studio-whatsapp" className="label">
              WhatsApp do estúdio
            </label>
            <input
              id="studio-whatsapp"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="field"
              placeholder="5511999990000"
              inputMode="tel"
            />
          </div>
          <div>
            <label htmlFor="hourly-rate" className="label">
              Valor por hora (R$)
            </label>
            <input
              id="hourly-rate"
              type="number"
              min={0}
              step="1"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label htmlFor="min-price" className="label">
              Valor mínimo (R$)
            </label>
            <input
              id="min-price"
              type="number"
              min={0}
              step="1"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="field"
            />
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="font-display text-xl text-cream">Multiplicadores</h2>
        <p className="mt-1 text-xs text-muted">
          Fórmula: horas × valor/hora × complexidade × estilo × região, com piso no valor mínimo.
        </p>
        <div className="mt-5 grid gap-6 lg:grid-cols-3">
          <div>
            <h3 className="label">Complexidade</h3>
            <div className="space-y-2.5">
              {Object.entries(complexity).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <label htmlFor={`cx-${key}`} className="text-sm text-muted">
                    {complexityLabels[key] ?? key}
                  </label>
                  <input
                    id={`cx-${key}`}
                    type="number"
                    step="0.05"
                    min={0}
                    value={value}
                    onChange={(e) => setComplexity((s) => ({ ...s, [key]: e.target.value }))}
                    className="field w-24 text-right"
                  />
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="label">Estilo</h3>
            <div className="space-y-2.5">
              {Object.entries(styles).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <label htmlFor={`st-${key}`} className="truncate text-sm text-muted">
                    {key}
                  </label>
                  <input
                    id={`st-${key}`}
                    type="number"
                    step="0.05"
                    min={0}
                    value={value}
                    onChange={(e) => setStyles((s) => ({ ...s, [key]: e.target.value }))}
                    className="field w-24 text-right"
                  />
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="label">Região</h3>
            <div className="space-y-2.5">
              {Object.entries(regions).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <label htmlFor={`rg-${key}`} className="truncate text-sm text-muted">
                    {key}
                  </label>
                  <input
                    id={`rg-${key}`}
                    type="number"
                    step="0.05"
                    min={0}
                    value={value}
                    onChange={(e) => setRegions((s) => ({ ...s, [key]: e.target.value }))}
                    className="field w-24 text-right"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving || readOnly} className="btn-primary">
          {saving ? "Salvando..." : readOnly ? "Somente leitura na demonstração" : "Salvar configurações"}
        </button>
        {error && <p className="text-sm text-red-300">{error}</p>}
        {message && <p className="text-sm text-emerald-300">{message}</p>}
      </div>
    </form>
  );
}
