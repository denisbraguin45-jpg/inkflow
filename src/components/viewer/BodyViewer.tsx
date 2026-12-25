"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import type { BodyParams } from "@/lib/bodyParams";
import type { BodyData } from "@/lib/bodyMorph";
import { defaultCamera, REGION_SCALE_CM, REGION_VIEWS } from "@/lib/regions";
import type { AnchorInput } from "@/lib/types";
import { buildBodyGeometries, loadBodyData, type EyeGeometryData } from "./bodyMesh";

export interface TattooFocus {
  faceIndex: number;
  baryU: number;
  baryV: number;
  baryW: number;
  widthCm: number;
  heightCm: number;
}

export interface ViewerApi {
  setRegion(id: string): void;
  resetCamera(): void;
  focusTattoo(t: TattooFocus): void;
  exportPng(): string | null;
}

export interface ViewerTattoo {
  id: string;
  assetUrl: string;
  faceIndex: number;
  baryU: number;
  baryV: number;
  baryW: number;
  widthCm: number;
  heightCm: number;
  rotation: number;
  tilt: number;
  opacity: number;
  visible: boolean;
}

interface Props {
  body: BodyParams;
  tattoos: ViewerTattoo[];
  placementEnabled?: boolean;
  selectedId?: string | null;
  onBodyClick?: (anchor: AnchorInput) => void;
  apiRef?: { current: ViewerApi | null };
  /** Abre a câmera já perto de uma tatuagem (usado na proposta do cliente). */
  initialFocus?: TattooFocus | null;
  className?: string;
}

const STAGE_BG = "#e3ddd3";

const textureCache = new Map<string, THREE.Texture>();

function loadTexture(url: string): Promise<THREE.Texture> {
  const cached = textureCache.get(url);
  if (cached) return Promise.resolve(cached);
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        textureCache.set(url, tex);
        resolve(tex);
      },
      undefined,
      () => reject(new Error("Falha ao carregar textura")),
    );
  });
}

/** Sombra suave de contato no chão do estúdio. */
function makeShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  g.addColorStop(0, "rgba(58,48,38,0.42)");
  g.addColorStop(0.35, "rgba(58,48,38,0.22)");
  g.addColorStop(0.7, "rgba(58,48,38,0.06)");
  g.addColorStop(1, "rgba(58,48,38,0)");
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(128, 128);
  ctx.scale(0.72, 1);
  ctx.translate(-128, -128);
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

/** Fundo de estúdio: parede clara em gradiente radial, como numa foto de catálogo. */
function makeBackdropTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(256, 190, 20, 256, 256, 400);
  g.addColorStop(0, "#f6f1ea");
  g.addColorStop(0.5, "#ebe4d9");
  g.addColorStop(1, "#d8cfc2");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function emptyGeometry(): THREE.BufferGeometry {
  return new THREE.BufferGeometry();
}

function eyeGeometry(e: EyeGeometryData | null): THREE.BufferGeometry {
  if (!e) return emptyGeometry();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(e.positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(e.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(e.indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function decalSignature(tattoos: ViewerTattoo[], selectedId: string | null | undefined): string {
  return (
    (selectedId ?? "") +
    "::" +
    tattoos
      .map(
        (t) =>
          `${t.id}|${t.faceIndex}|${t.baryU.toFixed(4)}|${t.baryV.toFixed(4)}|${t.baryW.toFixed(4)}|${t.widthCm}|${t.heightCm}|${t.rotation}|${t.tilt}|${t.opacity}|${t.visible ? 1 : 0}|${t.assetUrl.length}`,
      )
      .join(";")
  );
}

/** Ponto e normal do decalque no triângulo âncora (coordenadas baricêntricas). */
function anchorOnGeometry(
  geo: THREE.BufferGeometry,
  t: Pick<ViewerTattoo, "faceIndex" | "baryU" | "baryV" | "baryW">,
): { position: THREE.Vector3; normal: THREE.Vector3 } | null {
  const index = geo.index;
  const pos = geo.attributes.position as THREE.BufferAttribute | undefined;
  if (!index || !pos) return null;
  const face = Math.floor(t.faceIndex);
  if (!Number.isFinite(face) || face < 0 || face * 3 + 2 >= index.count) return null;
  const a = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3));
  const b = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3 + 1));
  const c = new THREE.Vector3().fromBufferAttribute(pos, index.getX(face * 3 + 2));
  const position = new THREE.Vector3()
    .copy(a)
    .multiplyScalar(t.baryU)
    .addScaledVector(b, t.baryV)
    .addScaledVector(c, t.baryW);
  const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  const len = normal.length();
  if (len < 1e-9) return null;
  normal.divideScalar(len);
  return { position, normal };
}

/** Câmera de close em uma tatuagem: alvo no ponto da âncora, olhando pela normal. */
function tattooView(
  geo: THREE.BufferGeometry,
  t: TattooFocus,
): { target: THREE.Vector3; position: THREE.Vector3 } | null {
  const anchor = anchorOnGeometry(geo, t);
  if (!anchor) return null;
  const size = Math.max(0.04, Math.max(t.widthCm, t.heightCm) / 100);
  const dist = Math.max(0.34, size * 3.4 + 0.2);
  const position = anchor.position.clone().addScaledVector(anchor.normal, dist);
  position.y += dist * 0.05;
  return { target: anchor.position.clone(), position };
}

export default function BodyViewer({
  body,
  tattoos,
  placementEnabled = false,
  selectedId = null,
  onBodyClick,
  apiRef,
  initialFocus = null,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;

  const [data, setData] = useState<BodyData | null>(null);
  const [loadError, setLoadError] = useState(false);

  const bodyRef = useRef(body);
  bodyRef.current = body;
  const tattoosRef = useRef(tattoos);
  tattoosRef.current = tattoos;
  const selectedRef = useRef(selectedId);
  selectedRef.current = selectedId;
  const placementRef = useRef(placementEnabled);
  placementRef.current = placementEnabled;
  const clickRef = useRef(onBodyClick);
  clickRef.current = onBodyClick;

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    bodyMesh: THREE.Mesh;
    bodyMaterial: THREE.MeshPhysicalMaterial;
    hairMesh: THREE.Mesh;
    hairMaterial: THREE.MeshStandardMaterial;
    eyeMesh: THREE.Mesh;
    eyeMaterial: THREE.MeshStandardMaterial;
    floor: THREE.Mesh;
    decalGroup: THREE.Group;
  } | null>(null);
  const tweenRef = useRef<{
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    start: number;
    duration: number;
  } | null>(null);
  const decalBuildRef = useRef(0);

  const bodyKey = `${body.gender}|${body.mass.toFixed(3)}|${body.muscle.toFixed(3)}|${body.heightCm.toFixed(2)}`;
  const decalKey = decalSignature(tattoos, selectedId);

  /* Carrega a malha + morph targets uma única vez */
  useEffect(() => {
    let alive = true;
    loadBodyData()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {
        if (alive) setLoadError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  /* Monta a cena quando os dados do corpo chegam */
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !data) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 560, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const backdrop = makeBackdropTexture();
    scene.background = backdrop;
    scene.fog = new THREE.Fog("#e6dfd4", 2.8, 7.5);

    const initial = bodyRef.current;
    const initialAspect = (container.clientWidth || 640) / (container.clientHeight || 560);
    const cam = defaultCamera(initialAspect);
    const camera = new THREE.PerspectiveCamera(34, initialAspect, 0.02, 80);
    camera.position.set(...cam.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...cam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.15;
    controls.maxDistance = Math.max(5.5, cam.position[2] * 1.35);
    controls.maxPolarAngle = Math.PI * 0.96;
    controls.update();
    controls.addEventListener("start", () => {
      tweenRef.current = null;
    });

    // Luz de estúdio claro: escultura de gesso com sombras suaves
    scene.add(new THREE.HemisphereLight(0xfffaf3, 0x7d7165, 0.72));
    const key = new THREE.DirectionalLight(0xfff3e4, 2.05);
    key.position.set(1.6, 2.8, 2.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdde7ff, 0.4);
    fill.position.set(-2.4, 1.4, 1.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 1.35);
    rim.position.set(-0.8, 2.4, -2.8);
    scene.add(rim);

    // Sombra de contato no piso
    // piso de estúdio (concreto claro) sob o modelo
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(8, 64),
      new THREE.MeshStandardMaterial({ color: new THREE.Color("#b7a897"), roughness: 0.96, metalness: 0 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.0015;
    scene.add(floor);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.1),
      new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, 0.001, 0.02);
    shadow.renderOrder = 1;
    scene.add(shadow);

    // Corpo branco liso, sem textura de pele
    const bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f4f3f0"),
      roughness: 0.8,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      sheen: 0.15,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color("#ffffff"),
    });
    const initialGeometries = buildBodyGeometries(data, initial);
    const bodyMesh = new THREE.Mesh(initialGeometries.body, bodyMaterial);
    bodyMesh.name = "body";
    scene.add(bodyMesh);

    // Abre perto da primeira tatuagem quando pedido (proposta do cliente).
    if (initialFocusRef.current) {
      const view = tattooView(initialGeometries.body, initialFocusRef.current);
      if (view) {
        camera.position.copy(view.position);
        controls.target.copy(view.target);
        controls.update();
      }
    }

    // Cabelo branco liso, sem textura e sem cor
    const hairMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f4f3f0"),
      roughness: 0.8,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    const hairMesh = new THREE.Mesh(initialGeometries.hair, hairMaterial);
    hairMesh.name = "hair";
    hairMesh.raycast = () => {};
    scene.add(hairMesh);

    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      roughness: 0.25,
      metalness: 0,
      alphaTest: 0.5,
    });
    const eyeMesh = new THREE.Mesh(eyeGeometry(initialGeometries.eyes), eyeMaterial);
    eyeMesh.name = "eyes";
    eyeMesh.renderOrder = 3;
    eyeMesh.raycast = () => {};
    scene.add(eyeMesh);

    const decalGroup = new THREE.Group();
    scene.add(decalGroup);

    // Textura dos olhos (MakeHuman CC0)
    loadTexture("/models/eye-brown.png")
      .then((tex) => {
        eyeMaterial.map = tex;
        eyeMaterial.needsUpdate = true;
      })
      .catch(() => {});

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      bodyMesh,
      bodyMaterial,
      hairMesh,
      hairMaterial,
      eyeMesh,
      eyeMaterial,
      floor,
      decalGroup,
    };

    // API para o editor
    const tweenTo = (target: THREE.Vector3, position: THREE.Vector3, duration = 520) => {
      tweenRef.current = {
        fromPos: camera.position.clone(),
        toPos: position.clone(),
        fromTarget: controls.target.clone(),
        toTarget: target.clone(),
        start: performance.now(),
        duration,
      };
    };

    const api: ViewerApi = {
      setRegion(id: string) {
        const region = REGION_VIEWS.find((r) => r.id === id);
        if (!region) return;
        const k = bodyRef.current.heightCm / REGION_SCALE_CM;
        const target = new THREE.Vector3(region.target[0] * k, region.target[1] * k, region.target[2] * k);
        const pos = new THREE.Vector3(
          target.x + region.offset[0] * k,
          target.y + region.offset[1] * k,
          target.z + region.offset[2] * k,
        );
        tweenTo(target, pos);
      },
      resetCamera() {
        const c = defaultCamera(camera.aspect);
        tweenTo(new THREE.Vector3(...c.target), new THREE.Vector3(...c.position));
      },
      focusTattoo(t: TattooFocus) {
        const view = tattooView(bodyMesh.geometry as THREE.BufferGeometry, t);
        if (view) tweenTo(view.target, view.position);
      },
      exportPng() {
        renderer.render(scene, camera);
        try {
          return renderer.domElement.toDataURL("image/png");
        } catch {
          return null;
        }
      },
    };
    if (apiRef) apiRef.current = api;

    // Raycast: clique no corpo → triângulo + baricêntricas (âncora presa à malha)
    const raycaster = new THREE.Raycaster();
    const bary = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!placementRef.current || !clickRef.current) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const py = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(px, py), camera);
      const hits = raycaster.intersectObject(bodyMesh, false);
      const hit = hits[0];
      const face = hit?.faceIndex;
      if (!hit || face === undefined || face === null) return;
      const geo = bodyMesh.geometry as THREE.BufferGeometry;
      const index = geo.index;
      const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
      if (!index || !posAttr) return;
      const local = bodyMesh.worldToLocal(hit.point.clone());
      const a = new THREE.Vector3().fromBufferAttribute(posAttr, index.getX(face * 3));
      const b = new THREE.Vector3().fromBufferAttribute(posAttr, index.getX(face * 3 + 1));
      const c = new THREE.Vector3().fromBufferAttribute(posAttr, index.getX(face * 3 + 2));
      if (!THREE.Triangle.getBarycoord(local, a, b, c, bary)) return;
      clickRef.current({
        faceIndex: face,
        u: bary.x,
        v: bary.y,
        w: bary.z,
      });
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 560;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const tween = tweenRef.current;
      if (tween) {
        const t = Math.min(1, (performance.now() - tween.start) / tween.duration);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        camera.position.lerpVectors(tween.fromPos, tween.toPos, ease);
        controls.target.lerpVectors(tween.fromTarget, tween.toTarget, ease);
        if (t >= 1) tweenRef.current = null;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      bodyMesh.geometry.dispose();
      bodyMaterial.dispose();
      hairMesh.geometry.dispose();
      hairMaterial.dispose();
      eyeMesh.geometry.dispose();
      eyeMaterial.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      shadow.geometry.dispose();
      (shadow.material as THREE.MeshBasicMaterial).map?.dispose();
      (shadow.material as THREE.Material).dispose();
      backdrop.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
      sceneRefs.current = null;
      if (apiRef) apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /* Atualiza o corpo quando gênero, massa, musculatura ou altura mudam */
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !data) return;
    const timer = window.setTimeout(() => {
      const next = buildBodyGeometries(data, bodyRef.current);
      refs.bodyMesh.geometry.dispose();
      refs.bodyMesh.geometry = next.body;
      refs.hairMesh.geometry.dispose();
      refs.hairMesh.geometry = next.hair;
      refs.eyeMesh.geometry.dispose();
      refs.eyeMesh.geometry = eyeGeometry(next.eyes);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [bodyKey, data]);

  /* Reenquadra a câmera ao mudar gênero (a altura não mexe na câmera) */
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const c = defaultCamera(refs.camera.aspect);
    refs.camera.position.set(...c.position);
    refs.controls.target.set(...c.target);
    refs.controls.update();
  }, [body.gender]);

  /* Regenera os decalques a partir das âncoras (com debounce) */
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !data) return;
    const buildId = ++decalBuildRef.current;
    const timer = window.setTimeout(async () => {
      const { bodyMesh, decalGroup } = refs;
      const currentTattoos = tattoosRef.current.filter((t) => t.visible);

      let textures: (THREE.Texture | null)[] = [];
      try {
        textures = await Promise.all(currentTattoos.map((t) => loadTexture(t.assetUrl).catch(() => null)));
      } catch {
        textures = currentTattoos.map(() => null);
      }
      if (buildId !== decalBuildRef.current) return;

      // Limpa decalques antigos
      for (const child of [...decalGroup.children]) {
        decalGroup.remove(child);
        const mesh = child as THREE.Mesh;
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }

      const geo = bodyMesh.geometry as THREE.BufferGeometry;
      currentTattoos.forEach((t, idx) => {
        const tex = textures[idx];
        if (!tex) return;
        const anchor = anchorOnGeometry(geo, t);
        if (!anchor) return;

        const qAlign = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), anchor.normal);
        const qSpin = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 0, 1),
          THREE.MathUtils.degToRad(t.rotation),
        );
        const qTilt = new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(1, 0, 0),
          THREE.MathUtils.degToRad(t.tilt),
        );
        const q = qAlign.multiply(qSpin).multiply(qTilt);
        const euler = new THREE.Euler().setFromQuaternion(q, "XYZ");

        const w = Math.max(0.5, t.widthCm) / 100;
        const h = Math.max(0.5, t.heightCm) / 100;
        const depth = Math.max(0.05, Math.min(0.085, Math.max(w, h) * 0.38));

        let decalGeo: THREE.BufferGeometry;
        try {
          decalGeo = new DecalGeometry(bodyMesh, anchor.position, euler, new THREE.Vector3(w, h, depth));
        } catch {
          return;
        }
        if (!decalGeo.attributes.position || decalGeo.attributes.position.count === 0) {
          decalGeo.dispose();
          return;
        }

        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: Math.min(1, Math.max(0.05, t.opacity)),
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
          roughness: 0.85,
          metalness: 0,
        });
        if (selectedRef.current === t.id) {
          mat.emissive = new THREE.Color("#e0a35a");
          mat.emissiveMap = tex;
          mat.emissiveIntensity = 0.14;
        }
        const mesh = new THREE.Mesh(decalGeo, mat);
        mesh.renderOrder = 2;
        mesh.raycast = () => {};
        decalGroup.add(mesh);
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [bodyKey, decalKey, data]);

  return (
    <div ref={containerRef} className={`relative ${className ?? "h-full w-full"}`} style={{ background: STAGE_BG }}>
      {!data && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-xs text-[#6f665c]">
          {!loadError && (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#b9ad9e] border-t-[#5d5348]" />
          )}
          {loadError ? "Não foi possível carregar o modelo 3D do corpo." : "Carregando escultura 3D..."}
        </div>
      )}
    </div>
  );
}
