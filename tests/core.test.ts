import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computePrice, DEFAULT_PRICE_SETTINGS, quoteFactors } from "@/lib/pricing";
import { priceQuote } from "@/lib/snapshotServer";
import { normalizeBody } from "@/lib/bodyParams";
import { computeMorph, parseBodyBin } from "@/lib/bodyMorph";
import { applyOpenPose } from "@/lib/bodyStyle";
import { resolveAnchorByRay } from "@/lib/bodyAnchor";

function loadBodyData() {
  const raw = fs.readFileSync(path.join(process.cwd(), "public", "models", "body.bin"));
  return parseBodyBin(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
}

describe("orçamento", () => {
  it("calcula horas × valor/hora com multiplicadores", () => {
    const price = computePrice({
      hours: 3,
      hourlyRate: 180,
      minPrice: 200,
      complexityFactor: 1.25,
      styleFactor: 1.1,
      regionFactor: 1,
    });
    expect(price).toBe(742.5);
  });

  it("respeita o valor mínimo do estúdio", () => {
    const price = computePrice({
      hours: 0.5,
      hourlyRate: 100,
      minPrice: 200,
      complexityFactor: 1,
      styleFactor: 1,
      regionFactor: 1,
    });
    expect(price).toBe(200);
  });

  it("usa o valor final editado pelo tatuador quando informado", () => {
    const fields = {
      region: "Antebraços",
      dimensions: "8 × 12 cm",
      style: "Fine line",
      complexity: "media",
      hours: 2,
      sessions: 2,
      notes: "",
      validUntil: "",
      finalPrice: 499.9,
    };
    const priced = priceQuote(DEFAULT_PRICE_SETTINGS, fields);
    expect(priced.computedPrice).toBe(360);
    expect(priced.finalPrice).toBe(499.9);
  });

  it("aplica fator de estilo e região das configurações", () => {
    const factors = quoteFactors(DEFAULT_PRICE_SETTINGS, "media", "Realismo", "Costas");
    expect(factors).toEqual({ complexityFactor: 1, styleFactor: 1.35, regionFactor: 1.25 });
  });
});

describe("corpo 3D com morph targets", () => {
  const data = loadBodyData();

  it("carrega a malha base e normaliza a altura com os pés no zero", () => {
    expect(data.body.baseCount).toBe(19158);
    expect(data.body.rvMap.length).toBe(14517);
    const body = normalizeBody({ gender: "female", heightCm: 175 });
    const morphed = computeMorph(data, body);
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < morphed.body.length; i += 3) {
      minY = Math.min(minY, morphed.body[i]);
      maxY = Math.max(maxY, morphed.body[i]);
    }
    expect(minY).toBeCloseTo(0, 4);
    expect(maxY).toBeCloseTo(1.75, 4);
  });

  it("massa maior aumenta o abdômen na mesma altura", () => {
    const measure = (mass: number) => {
      const morphed = computeMorph(data, normalizeBody({ gender: "female", mass, muscle: 0.3, heightCm: 168 }));
      let maxFront = -Infinity;
      for (let i = 0; i < morphed.body.length; i += 3) {
        const x = morphed.body[i];
        const y = morphed.body[i + 1];
        const z = morphed.body[i + 2];
        if (Math.abs(x) < 0.22 && y > 1.0 && y < 1.12) maxFront = Math.max(maxFront, z);
      }
      return maxFront;
    };
    expect(measure(0.9)).toBeGreaterThan(measure(0.15) + 0.005);
  });

  it("âncora por triângulo + baricêntricas aponta para o ponto atingido pelo raio", () => {
    const body = normalizeBody({ gender: "female", mass: 0.35, muscle: 0.8, heightCm: 166 });
    const anchor = resolveAnchorByRay(data, body, [0.05, 1.25, 2], [0, 0, -1]);
    expect(anchor.faceIndex).toBeGreaterThanOrEqual(0);
    expect(anchor.u + anchor.v + anchor.w).toBeCloseTo(1, 5);
    expect(anchor.point[2]).toBeGreaterThan(0.05);

    const morphed = applyOpenPose(computeMorph(data, body).body, body.heightCm / 100);
    const idx = data.body.indices;
    const f = anchor.faceIndex;
    const [ia, ib, ic] = [idx[f * 3], idx[f * 3 + 1], idx[f * 3 + 2]];
    for (const axis of [0, 1, 2]) {
      const p =
        morphed[ia * 3 + axis] * anchor.u +
        morphed[ib * 3 + axis] * anchor.v +
        morphed[ic * 3 + axis] * anchor.w;
      expect(p).toBeCloseTo(anchor.point[axis], 4);
    }
  });
});
