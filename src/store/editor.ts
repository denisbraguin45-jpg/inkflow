"use client";

import { create } from "zustand";
import { BODY_PRESETS, normalizeBody, type BodyParams } from "@/lib/bodyParams";
import { MAX_TATTOOS_PER_PROJECT } from "@/lib/plans";
import type { AnchorInput, AssetLite, TattooData } from "@/lib/types";

export interface EditorState {
  projectId: string;
  name: string;
  clientId: string | null;
  body: BodyParams;
  tattoos: TattooData[];
  selectedId: string | null;
  armedAsset: AssetLite | null;
  dirty: boolean;
  init: (payload: {
    projectId: string;
    name: string;
    clientId: string | null;
    body: BodyParams;
    tattoos: TattooData[];
  }) => void;
  setName: (name: string) => void;
  setClientId: (clientId: string | null) => void;
  setBody: (patch: Partial<BodyParams>) => void;
  setPreset: (preset: keyof typeof BODY_PRESETS) => void;
  select: (id: string | null) => void;
  armAsset: (asset: AssetLite | null) => void;
  addTattoo: (anchor: AnchorInput, asset: AssetLite) => boolean;
  updateTattoo: (id: string, patch: Partial<TattooData>) => void;
  duplicateTattoo: (id: string) => boolean;
  removeTattoo: (id: string) => void;
  moveLayer: (id: string, dir: -1 | 1) => void;
  markSaved: () => void;
}

function nextOrder(tattoos: TattooData[]): number {
  return tattoos.reduce((max, t) => Math.max(max, t.sortOrder), 0) + 1;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  projectId: "",
  name: "",
  clientId: null,
  body: normalizeBody(null),
  tattoos: [],
  selectedId: null,
  armedAsset: null,
  dirty: false,

  init: ({ projectId, name, clientId, body, tattoos }) =>
    set({
      projectId,
      name,
      clientId,
      body: normalizeBody(body),
      tattoos: [...tattoos].sort((a, b) => a.sortOrder - b.sortOrder),
      selectedId: tattoos[0]?.id ?? null,
      armedAsset: null,
      dirty: false,
    }),

  setName: (name) => set({ name, dirty: true }),
  setClientId: (clientId) => set({ clientId, dirty: true }),

  setBody: (patch) =>
    set((s) => ({
      body: normalizeBody({ ...s.body, ...patch }),
      dirty: true,
    })),

  setPreset: (preset) =>
    set((s) => {
      const p = BODY_PRESETS[preset];
      return {
        body: normalizeBody({ ...s.body, preset, mass: p.mass, muscle: p.muscle }),
        dirty: true,
      };
    }),

  select: (selectedId) => set({ selectedId }),

  armAsset: (armedAsset) => set({ armedAsset }),

  addTattoo: (anchor, asset) => {
    const state = get();
    if (state.tattoos.length >= MAX_TATTOOS_PER_PROJECT) return false;
    const aspect = asset.width > 0 && asset.height > 0 ? asset.width / asset.height : 1;
    const maxSide = 10;
    const widthCm = aspect >= 1 ? maxSide : maxSide * aspect;
    const heightCm = aspect >= 1 ? maxSide / aspect : maxSide;
    const tattoo: TattooData = {
      id: crypto.randomUUID(),
      assetId: asset.id,
      assetName: asset.name,
      assetUrl: asset.url ?? `/api/assets/${asset.id}/file`,
      sortOrder: nextOrder(state.tattoos),
      faceIndex: anchor.faceIndex,
      baryU: anchor.u,
      baryV: anchor.v,
      baryW: anchor.w,
      widthCm: Math.round(widthCm * 10) / 10,
      heightCm: Math.round(heightCm * 10) / 10,
      rotation: 0,
      tilt: 0,
      opacity: 1,
      visible: true,
    };
    set({
      tattoos: [...state.tattoos, tattoo],
      selectedId: tattoo.id,
      dirty: true,
    });
    return true;
  },

  updateTattoo: (id, patch) =>
    set((s) => ({
      tattoos: s.tattoos.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      dirty: true,
    })),

  duplicateTattoo: (id) => {
    const state = get();
    const source = state.tattoos.find((t) => t.id === id);
    if (!source || state.tattoos.length >= MAX_TATTOOS_PER_PROJECT) return false;
    // Desloca a âncora no plano do triângulo (baricêntricas extrapoladas) para a cópia não ficar sobreposta.
    const copy: TattooData = {
      ...source,
      id: crypto.randomUUID(),
      sortOrder: nextOrder(state.tattoos),
      baryU: source.baryU + 0.5,
      baryV: source.baryV - 0.25,
      baryW: source.baryW - 0.25,
      rotation: source.rotation,
    };
    set({
      tattoos: [...state.tattoos, copy],
      selectedId: copy.id,
      dirty: true,
    });
    return true;
  },

  removeTattoo: (id) =>
    set((s) => {
      const tattoos = s.tattoos.filter((t) => t.id !== id);
      return {
        tattoos,
        selectedId: s.selectedId === id ? (tattoos[tattoos.length - 1]?.id ?? null) : s.selectedId,
        dirty: true,
      };
    }),

  moveLayer: (id, dir) =>
    set((s) => {
      const sorted = [...s.tattoos].sort((a, b) => a.sortOrder - b.sortOrder);
      const idx = sorted.findIndex((t) => t.id === id);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return s;
      const a = sorted[idx];
      const b = sorted[swapIdx];
      const tattoos = s.tattoos.map((t) => {
        if (t.id === a.id) return { ...t, sortOrder: b.sortOrder };
        if (t.id === b.id) return { ...t, sortOrder: a.sortOrder };
        return t;
      });
      return { tattoos, dirty: true };
    }),

  markSaved: () => set({ dirty: false }),
}));
