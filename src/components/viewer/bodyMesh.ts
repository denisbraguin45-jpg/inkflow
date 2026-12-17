import * as THREE from "three";
import type { BodyParams } from "@/lib/bodyParams";
import { computeMorph, parseBodyBin, type BodyData } from "@/lib/bodyMorph";

let bodyDataPromise: Promise<BodyData> | null = null;

/** Carrega e faz cache de /models/body.bin (malha MakeHuman/MPFB2 CC0 + morph targets). */
export function loadBodyData(): Promise<BodyData> {
  if (!bodyDataPromise) {
    bodyDataPromise = fetch("/models/body.bin")
      .then((res) => {
        if (!res.ok) throw new Error("Não foi possível carregar o modelo 3D do corpo.");
        return res.arrayBuffer();
      })
      .then(parseBodyBin)
      .catch((err) => {
        bodyDataPromise = null;
        throw err;
      });
  }
  return bodyDataPromise;
}

function toGeometry(positions: Float32Array, indices: Uint16Array): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/** Gera a geometria do corpo com gênero, massa, musculatura e altura aplicados. */
export function buildBodyGeometry(data: BodyData, body: BodyParams): THREE.BufferGeometry {
  const morphed = computeMorph(data, body);
  return toGeometry(morphed.body, data.body.indices);
}
