import * as THREE from "three";
import type { BodyParams } from "@/lib/bodyParams";
import { computeMorph, parseBodyBin, type BodyData } from "@/lib/bodyMorph";
import { applyOpenPose, fitProxy } from "@/lib/bodyStyle";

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

function toGeometry(
  positions: Float32Array,
  indices: Uint16Array,
  uvs?: Float32Array,
): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  if (uvs) geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

export interface EyeGeometryData {
  positions: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
}

export interface PatchData {
  positions: Float32Array;
  indices: Uint16Array;
}

export interface BodyGeometries {
  body: THREE.BufferGeometry;
  hair: THREE.BufferGeometry;
  eyes: EyeGeometryData | null;
}

/**
 * Gera a geometria do corpo (morphs + pose de estúdio, com UV), o cabelo e os
 * olhos (proxies MakeHuman encaixados na malha).
 */
export function buildBodyGeometries(data: BodyData, body: BodyParams): BodyGeometries {
  const { body: morphed, base } = computeMorph(data, body);
  const heightMeters = body.heightCm / 100;
  const posed = applyOpenPose(morphed, heightMeters);
  const hair = fitProxy(data.hair[body.gender], base);
  const eyes = fitProxy(data.eye, base);
  const bodyGeo = toGeometry(posed, data.body.indices, data.body.uv);
  return {
    body: bodyGeo,
    hair: toGeometry(hair.positions, hair.indices, hair.uvs),
    eyes: { positions: eyes.positions, uvs: eyes.uvs, indices: eyes.indices },
  };
}
