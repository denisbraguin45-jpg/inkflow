import * as THREE from "three";
import type { BodyParams } from "@/lib/bodyParams";
import { computeMorph, parseBodyBin, type BodyData } from "@/lib/bodyMorph";
import { applyOpenPose, buildHairCap } from "@/lib/bodyStyle";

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

export interface BodyGeometries {
  body: THREE.BufferGeometry;
  hair: THREE.BufferGeometry;
}

/** Gera a geometria do corpo (morphs + pose aberta) e o cabelo padrão. */
export function buildBodyGeometries(data: BodyData, body: BodyParams): BodyGeometries {
  const morphed = computeMorph(data, body);
  const heightMeters = body.heightCm / 100;
  const posed = applyOpenPose(morphed.body, heightMeters);
  const hair = buildHairCap(posed, data.body.indices, heightMeters, body.gender);
  return {
    body: toGeometry(posed, data.body.indices),
    hair: toGeometry(hair.positions, hair.indices),
  };
}
