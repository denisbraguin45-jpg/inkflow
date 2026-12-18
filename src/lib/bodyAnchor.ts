import * as THREE from "three";
import type { BodyParams } from "./bodyParams";
import { computeMorph, type BodyData } from "./bodyMorph";
import { applyOpenPose } from "./bodyStyle";
import type { AnchorInput } from "./types";

export interface ResolvedAnchor extends AnchorInput {
  point: [number, number, number];
  normal: [number, number, number];
}

/**
 * Dispara um raio contra o corpo já com os morphs aplicados e devolve a âncora
 * (triângulo + baricêntricas) usada por seed e testes. Rodar no servidor/Node.
 */
export function resolveAnchorByRay(
  data: BodyData,
  body: BodyParams,
  origin: [number, number, number],
  dir: [number, number, number],
): ResolvedAnchor {
  const { body: morphed } = computeMorph(data, body);
  const positions = applyOpenPose(morphed, body.heightCm / 100);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setIndex(new THREE.BufferAttribute(data.body.indices, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld(true);

  const ray = new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...dir).normalize());
  const hit = ray.intersectObject(mesh, false)[0];
  const face = hit?.faceIndex;
  if (!hit || face === undefined || face === null || !hit.face) {
    geo.dispose();
    (mesh.material as THREE.Material).dispose();
    throw new Error("O raio não encontrou a superfície do corpo.");
  }

  const index = geo.index!;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const a = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3));
  const b = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3 + 1));
  const c = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3 + 2));
  const bary = THREE.Triangle.getBarycoord(hit.point, a, b, c, new THREE.Vector3());
  if (!bary) {
    geo.dispose();
    (mesh.material as THREE.Material).dispose();
    throw new Error("Triângulo degenerado na superfície do corpo.");
  }
  const result: ResolvedAnchor = {
    faceIndex: face,
    u: bary.x,
    v: bary.y,
    w: bary.z,
    point: [hit.point.x, hit.point.y, hit.point.z],
    normal: [hit.face.normal.x, hit.face.normal.y, hit.face.normal.z],
  };
  geo.dispose();
  (mesh.material as THREE.Material).dispose();
  return result;
}
