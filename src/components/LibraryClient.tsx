"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

interface AssetItem {
  id: string;
  name: string;
  category: string;
  favorite: boolean;
  width: number;
  height: number;
  usage: number;
  createdAt: string;
}

const DEFAULT_CATEGORIES = ["Fine line", "Blackwork", "Realismo", "Minimalista", "Old school", "Aquarela", "Sem categoria"];
const MAX_SIDE = 2048;
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Remove o fundo branco de JPG apenas onde o branco está conectado à borda
 * (preenchimento por inundação). Assim detalhes claros dentro do desenho —
 * olhos, pétalas, áreas do traço — não são apagados.
 */
function removeWhiteBackground(data: Uint8ClampedArray, width: number, height: number) {
  const T = 232;
  const total = width * height;
  const bg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const isWhite = (idx: number) => {
    const o = idx * 4;
    return data[o + 3] > 0 && Math.min(data[o], data[o + 1], data[o + 2]) >= T;
  };
  const push = (idx: number) => {
    if (bg[idx] || !isWhite(idx)) return;
    bg[idx] = 1;
    queue[tail++] = idx;
  };
  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) push(idx - 1);
    if (x < width - 1) push(idx + 1);
    if (y > 0) push(idx - width);
    if (y < height - 1) push(idx + width);
  }
  for (let idx = 0; idx < total; idx++) {
    if (bg[idx]) {
      data[idx * 4 + 3] = 0;
      continue;
    }
    const o = idx * 4;
    if (data[o + 3] === 0) continue;
    const min = Math.min(data[o], data[o + 1], data[o + 2]);
    if (min <= 200) continue;
    const x = idx % width;
    const y = (idx - x) / width;
    const touchesBg =
      (x > 0 && bg[idx - 1]) ||
      (x < width - 1 && bg[idx + 1]) ||
      (y > 0 && bg[idx - width]) ||
      (y < height - 1 && bg[idx + width]);
    if (touchesBg) {
      data[o + 3] = Math.max(0, Math.min(255, Math.round(255 * ((T - min) / (T - 200)))));
    }
  }
}

async function processImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  if (bitmap.width < 128 || bitmap.height < 128) {
    bitmap.close();
    throw new Error("Imagem muito pequena: use pelo menos 128 px no menor lado.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Seu navegador não permitiu processar a imagem.");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);

  if (file.type === "image/jpeg") {
    // JPG não tem transparência: remove o branco conectado à borda e suaviza a franja.
    const img = ctx.getImageData(0, 0, width, height);
    removeWhiteBackground(img.data, width, height);
    ctx.putImageData(img, 0, 0);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Falha ao converter a imagem."))), "image/png");
  });
  bitmap.close();
  return { blob, width, height };
}

interface StarterItem {
  id: string;
  name: string;
  category: string;
  url?: string;
}

export default function LibraryClient({
  assets,
  used,
  limit,
  starterTattoos = [],
  readOnly = false,
}: {
  assets: AssetItem[];
  used: number;
  limit: number;
  starterTattoos?: StarterItem[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Fine line");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Todos");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [starterFilter, setStarterFilter] = useState("Todos");
  const [busyStarter, setBusyStarter] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const a of assets) if (a.category) set.add(a.category);
    return Array.from(set);
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      const matchText = !q || a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
      const matchCat =
        filter === "Todos" || (filter === "Favoritos" ? a.favorite : a.category === filter);
      return matchText && matchCat;
    });
  }, [assets, search, filter]);

  const starterCategories = useMemo(
    () => ["Todos", ...Array.from(new Set(starterTattoos.map((s) => s.category)))],
    [starterTattoos],
  );
  const starterFiltered = useMemo(
    () => (starterFilter === "Todos" ? starterTattoos : starterTattoos.filter((s) => s.category === starterFilter)),
    [starterTattoos, starterFilter],
  );
  const assetKeys = useMemo(() => new Set(assets.map((a) => `${a.category}\u0000${a.name}`)), [assets]);

  async function importStarter(slugs?: string[]) {
    setBusyStarter(slugs && slugs.length === 1 ? slugs[0] : "all");
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/assets/starter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slugs ? { slugs } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível adicionar os modelos.");
      const parts: string[] = [];
      if (data.added) parts.push(`${data.added} ${data.added === 1 ? "modelo adicionado" : "modelos adicionados"} à biblioteca.`);
      if (data.skipped) parts.push(`${data.skipped} já ${data.skipped === 1 ? "estava" : "estavam"} na biblioteca.`);
      if (data.limitReached) parts.push("Limite de desenhos do plano atingido.");
      setMessage(parts.join(" ") || "Todos os modelos já estão na biblioteca.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível adicionar os modelos.");
    } finally {
      setBusyStarter(null);
    }
  }

  function pickFile(f: File | null) {
    setError("");
    setMessage("");
    if (!f) {
      setFile(null);
      setPreview(null);
      return;
    }
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(f.type)) {
      setError("Formato aceito: PNG, JPG ou SVG.");
      return;
    }
    if (f.size > MAX_BYTES) {
      setError("O arquivo passa de 10 MB.");
      return;
    }
    if (f.type === "image/svg+xml" && f.size > 1024 * 1024) {
      setError("SVG limitado a 1 MB. Exporte em PNG se for maior.");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    if (!name) setName(f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 60));
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Selecione um arquivo PNG, JPG ou SVG.");
      return;
    }
    setUploading(true);
    setError("");
    setMessage("");
    try {
      let blob: Blob;
      let width = 0;
      let height = 0;
      if (file.type === "image/svg+xml") {
        blob = file;
      } else {
        const processed = await processImage(file);
        blob = processed.blob;
        width = processed.width;
        height = processed.height;
      }
      const form = new FormData();
      form.append("file", new File([blob], file.type === "image/svg+xml" ? "desenho.svg" : "desenho.png", { type: file.type }));
      form.append("name", name.trim() || "Desenho sem nome");
      form.append("category", category || "Sem categoria");
      form.append("width", String(width));
      form.append("height", String(height));
      const res = await fetch("/api/assets", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha no upload.");
      setMessage(
        file.type === "image/jpeg"
          ? "Desenho salvo. O fundo branco conectado à borda foi removido — confira as bordas."
          : file.type === "image/svg+xml"
            ? "SVG convertido em PNG transparente em alta resolução e salvo."
            : "Desenho salvo na biblioteca.",
      );
      setFile(null);
      setPreview(null);
      setName("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha no upload.");
    } finally {
      setUploading(false);
    }
  }

  async function toggleFavorite(a: AssetItem) {
    setBusyId(a.id);
    try {
      await fetch(`/api/assets/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ favorite: !a.favorite }),
      });
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(a: AssetItem) {
    if (!window.confirm(`Excluir "${a.name}" da biblioteca?`)) return;
    setBusyId(a.id);
    setError("");
    setMessage("");
    try {
      const res = await fetch(`/api/assets/${a.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Não foi possível excluir.");
      setMessage("Desenho excluído.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={upload} className="card grid gap-4 p-5 lg:grid-cols-[220px_1fr]">
        <label
          htmlFor="asset-file"
          className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line2 bg-panel2/50 p-3 text-center transition hover:border-copper/50"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Pré-visualização do desenho" className="max-h-36 max-w-full object-contain" />
          ) : (
            <>
              <span className="font-display text-2xl text-copper">+</span>
              <span className="mt-1 text-sm text-cream">Enviar PNG, JPG ou SVG</span>
              <span className="mt-1 text-xs text-muted">até 10 MB · mínimo 128 px · SVG vira PNG 2.048 px</span>
            </>
          )}
          <input
            ref={fileRef}
            id="asset-file"
            type="file"
            accept="image/png,image/jpeg,image/svg+xml"
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <div className="grid content-start gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2 flex items-center justify-between">
            <h2 className="font-display text-xl text-cream">Novo desenho</h2>
            <span className="text-xs text-muted tabular-nums">
              {used}/{limit} desenhos no plano
            </span>
          </div>
          <div>
            <label htmlFor="asset-name" className="label">
              Nome
            </label>
            <input
              id="asset-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field"
              placeholder="Ex.: Flor fine line"
              maxLength={80}
            />
          </div>
          <div>
            <label htmlFor="asset-category" className="label">
              Categoria
            </label>
            <select id="asset-category" value={category} onChange={(e) => setCategory(e.target.value)} className="field">
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={uploading || !file || readOnly} className="btn-primary">
              {uploading ? "Enviando..." : "Salvar na biblioteca"}
            </button>
            <p className="text-xs leading-relaxed text-muted">
              PNG transparente é o formato ideal. Em JPG, o fundo branco ligado à borda é removido. SVG é vetorizado em PNG transparente.
            </p>
          </div>
          {error && <p className="text-sm text-red-300 sm:col-span-2">{error}</p>}
          {message && <p className="text-sm text-emerald-300 sm:col-span-2">{message}</p>}
        </div>
      </form>

      {starterTattoos.length > 0 && (
        <section className="card p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-display text-xl text-cream">Modelos prontos InkFlow</h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted">
                {starterTattoos.length} artes em domínio público (CC0): blackwork, fine line, minimalista, realismo e velha escola.
                Adicione à sua biblioteca e use no corpo do modelo. {" "}
                {readOnly
                  ? "Na conta de demonstração, os modelos ficam disponíveis direto no editor."
                  : "Cada modelo copiado conta como um desenho do plano."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => importStarter()}
              disabled={readOnly || busyStarter !== null}
              className="btn-primary shrink-0"
            >
              {busyStarter === "all" ? "Adicionando..." : "Adicionar todos"}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {starterCategories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setStarterFilter(c)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  starterFilter === c
                    ? "border-copper/60 bg-copper/15 text-copper"
                    : "border-line bg-panel text-muted hover:text-cream"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
            {starterFiltered.map((s) => {
              const inLibrary = assetKeys.has(`${s.category}\u0000${s.name}`);
              return (
                <div key={s.id} className="flex flex-col rounded-xl border border-line bg-panel2/50 p-2">
                  <div className="flex aspect-square items-center justify-center rounded-lg bg-[#f3eee6] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.url}
                      alt={s.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
                    />
                  </div>
                  <p className="mt-2 truncate text-xs font-medium text-cream" title={s.name}>
                    {s.name}
                  </p>
                  <p className="text-[10px] text-muted">{s.category}</p>
                  <button
                    type="button"
                    onClick={() => importStarter([s.id.replace(/^starter:/, "")])}
                    disabled={readOnly || inLibrary || busyStarter !== null}
                    className="mt-2 rounded-lg border border-line px-2 py-1.5 text-[11px] text-cream transition hover:border-copper/50 disabled:cursor-default disabled:border-transparent disabled:bg-transparent disabled:text-muted disabled:opacity-70"
                  >
                    {inLibrary
                      ? "Na biblioteca"
                      : busyStarter === s.id.replace(/^starter:/, "")
                        ? "Adicionando..."
                        : "Adicionar"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome ou categoria..."
          className="field sm:max-w-xs"
          aria-label="Buscar desenhos"
        />
        <div className="flex flex-wrap gap-1.5">
          {["Todos", "Favoritos", ...categories.filter((c) => c !== "Sem categoria")].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                filter === c
                  ? "border-copper/60 bg-copper/15 text-copper"
                  : "border-line bg-panel text-muted hover:text-cream"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card px-6 py-14 text-center">
          <p className="font-display text-xl text-cream">Nenhum desenho encontrado</p>
          <p className="mt-2 text-sm text-muted">
            {assets.length === 0 ? "Envie o primeiro PNG transparente acima." : "Ajuste a busca ou o filtro de categoria."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((a) => (
            <div key={a.id} className="card group flex flex-col overflow-hidden">
              <div className="relative flex aspect-square items-center justify-center bg-[repeating-conic-gradient(#efe8de_0%_25%,#f8f4ee_0%_50%)] bg-[length:20px_20px] p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/assets/${a.id}/file`}
                  alt={a.name}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
                />
                <button
                  type="button"
                  onClick={() => toggleFavorite(a)}
                  disabled={busyId === a.id || readOnly}
                  aria-label={a.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                  className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border text-sm transition ${
                    a.favorite
                      ? "border-copper/60 bg-copper/20 text-copper"
                      : "border-line bg-base/70 text-muted hover:text-copper"
                  }`}
                >
                  {a.favorite ? "★" : "☆"}
                </button>
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="truncate text-sm font-medium text-cream">{a.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {a.category}
                  {a.width && a.height ? ` · ${a.width}×${a.height}` : ""}
                  {a.usage > 0 ? ` · em ${a.usage} ${a.usage === 1 ? "projeto" : "projetos"}` : ""}
                </p>
                <div className="mt-3 flex justify-end">
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => remove(a)}
                      disabled={busyId === a.id}
                      className="text-xs text-muted transition hover:text-red-300 disabled:opacity-50"
                    >
                      Excluir
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
