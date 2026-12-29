"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { skinHex, type BodyParams } from "@/lib/bodyParams";
import type { BodyData } from "@/lib/bodyMorph";
import { defaultCamera, REGION_SCALE_CM, REGION_VIEWS, showcaseCamera } from "@/lib/regions";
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

export interface ExportPngOptions {
  /** Largura em pixels do PNG exportado (padrão 2048). */
  width?: number;
  /** Sem fundo de estúdio (fundo transparente, só corpo e tatuagens). */
  transparent?: boolean;
}

export interface ViewerApi {
  setRegion(id: string): void;
  resetCamera(): void;
  focusTattoo(t: TattooFocus): void;
  exportPng(opts?: ExportPngOptions): string | null;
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
  /** Vitrine da página inicial: gira devagar, sem zoom/pan e libera a rolagem vertical no toque. */
  showcase?: boolean;
  /** Boneca branca de estúdio (vitrine e demonstração): pele, cabelo e olhos brancos, sem textura de pele. */
  mannequin?: boolean;
  className?: string;
}

const STAGE_BG = "#e3ddd3";

/** Cor média das texturas de pele MakeHuman (usada para calcular o tom escolhido). */
const SKIN_MEAN: Record<"male" | "female", [number, number, number]> = {
  female: [206, 158, 131],
  male: [224, 168, 137],
};

/** Ganho de cor aplicado sobre a textura de pele para chegar no tom escolhido. */
function skinGain(gender: "male" | "female", toneId: string): THREE.Color {
  const hex = skinHex(toneId).replace("#", "");
  const r = parseInt(hex.slice(0, 2), 16) || 226;
  const g = parseInt(hex.slice(2, 4), 16) || 191;
  const b = parseInt(hex.slice(4, 6), 16) || 164;
  const mean = SKIN_MEAN[gender];
  // 0,84 compensa a luz do estúdio para o tom não estourar para o branco.
  const k = 0.84;
  return new THREE.Color(
    Math.min(1.2, (r / mean[0]) * k),
    Math.min(1.2, (g / mean[1]) * k),
    Math.min(1.2, (b / mean[2]) * k),
  );
}

function skinUrl(gender: "male" | "female"): string {
  return gender === "male" ? "/models/skin-male.jpg" : "/models/skin-female.jpg";
}

function hairUrl(gender: "male" | "female"): string {
  return gender === "male" ? "/models/hair-male.webp" : "/models/hair-female.webp";
}

const MAX_ANISOTROPY = 8;

const textureCache = new Map<string, Promise<THREE.Texture>>();

function loadTexture(url: string): Promise<THREE.Texture> {
  const cached = textureCache.get(url);
  if (cached) return cached;
  const promise = new Promise<THREE.Texture>((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = MAX_ANISOTROPY;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        resolve(tex);
      },
      undefined,
      () => {
        textureCache.delete(url);
        reject(new Error("Falha ao carregar textura"));
      },
    );
  });
  textureCache.set(url, promise);
  return promise;
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

/** Versão branca de uma textura com transparência (fios de cabelo brancos). */
function loadWhiteTexture(url: string): Promise<THREE.Texture> {
  return loadTexture(url).then((src) => {
    const img = src.image as HTMLImageElement;
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || img.width || 512;
    c.height = img.naturalHeight || img.height || 512;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#f4f1ec";
    ctx.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = MAX_ANISOTROPY;
    tex.needsUpdate = true;
    return tex;
  });
}

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(url);
      reject(new Error("Falha ao carregar desenho"));
    };
    img.src = url;
  });
  imageCache.set(url, promise);
  return promise;
}

/**
 * Prepara a arte como tinta sobre branco, para ser multiplicada pela pele.
 * - fundo branco: onde é branco, a pele não muda;
 * - tinta escurece a pele real (sombra, tom e textura continuam visíveis);
 * - preto vira #1c1b22 (mais natural que preto puro) e o contraste cai ~10%;
 * - borda levemente desfocada (feather) e margem branca de 8% para não esticar a borda.
 */
const INK_PAD = 0.08;
const INK_WRAP = 1.6;
const INK_MAX_SIDE = 1024;

async function buildInkTexture(url: string, opacity: number): Promise<THREE.CanvasTexture> {
  const img = await loadImage(url);
  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 512;
  const scale = Math.min(1, INK_MAX_SIDE / Math.max(srcW, srcH));
  const artW = Math.max(1, Math.round(srcW * scale));
  const artH = Math.max(1, Math.round(srcH * scale));
  const padX = Math.round((artW * INK_PAD) / (1 - 2 * INK_PAD));
  const padY = Math.round((artH * INK_PAD) / (1 - 2 * INK_PAD));
  const cw = artW + padX * 2;
  const ch = artH + padY * 2;

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, cw, ch);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = Math.min(1, Math.max(0.05, opacity)) * 0.9;
  try {
    ctx.filter = "blur(0.6px)";
  } catch {
    // Safari antigo ignora o filtro; o resultado continua válido.
  }
  ctx.drawImage(img, padX, padY, artW, artH);
  ctx.filter = "none";
  ctx.globalAlpha = 1;

  // Piso de tinta: nenhum pixel fica mais escuro que #1c1b22; branco continua branco.
  ctx.globalCompositeOperation = "lighten";
  ctx.fillStyle = "#1c1b22";
  ctx.fillRect(0, 0, cw, ch);
  ctx.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISOTROPY;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(INK_WRAP, INK_WRAP);
  tex.offset.set((1 - INK_WRAP) / 2, (1 - INK_WRAP) / 2);
  tex.needsUpdate = true;
  return tex;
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
function makeBackdropTexture(dark = false): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(256, 190, 20, 256, 256, 400);
  if (dark) {
    // Estúdio escuro: faz a boneca branca e as artes se destacarem.
    g.addColorStop(0, "#3a3733");
    g.addColorStop(0.5, "#262422");
    g.addColorStop(1, "#141312");
  } else {
    g.addColorStop(0, "#f6f1ea");
    g.addColorStop(0.5, "#ebe4d9");
    g.addColorStop(1, "#d8cfc2");
  }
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

function decalSignature(
  tattoos: ViewerTattoo[],
  selectedId: string | null | undefined,
  skinTone: string,
): string {
  return (
    skinTone +
    "::" +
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
  showcase = false,
  mannequin = false,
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
  const showcaseRef = useRef(showcase);
  showcaseRef.current = showcase;
  const mannequinRef = useRef(mannequin);
  mannequinRef.current = mannequin;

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
    shadow: THREE.Mesh;
    backdrop: THREE.Texture;
    envTexture: THREE.Texture;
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
  const decalKey = decalSignature(tattoos, selectedId, body.skinTone);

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

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 560, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = showcaseRef.current ? "pan-y" : "none";
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    const mannequinMode = mannequinRef.current;
    const scene = new THREE.Scene();
    const backdrop = makeBackdropTexture(mannequinMode);
    scene.background = backdrop;
    scene.fog = new THREE.Fog(mannequinMode ? "#1c1b19" : "#e6dfd4", 2.8, 7.5);

    // Iluminação de estúdio (RoomEnvironment, CC0 do Three.js) para reflexos suaves na pele.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmrem.dispose();

    const initial = bodyRef.current;
    const initialAspect = (container.clientWidth || 640) / (container.clientHeight || 560);
    const cam = showcaseRef.current ? showcaseCamera(initialAspect) : defaultCamera(initialAspect);
    const camera = new THREE.PerspectiveCamera(34, initialAspect, 0.02, 80);
    camera.position.set(...cam.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...cam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.15;
    controls.maxDistance = Math.max(5.5, cam.position[2] * 1.35);
    controls.maxPolarAngle = Math.PI * 0.96;
    controls.autoRotate = showcaseRef.current;
    controls.autoRotateSpeed = 1.4;
    controls.enableZoom = !showcaseRef.current;
    controls.enablePan = !showcaseRef.current;
    // O OrbitControls grava touch-action: none ao conectar; na vitrine o toque
    // vertical precisa rolar a página (o giro fica no arrasto horizontal).
    if (showcaseRef.current) renderer.domElement.style.touchAction = "pan-y";
    controls.update();
    let startAzimuth = 0;
    controls.addEventListener("start", () => {
      tweenRef.current = null;
      controls.autoRotate = false;
      startAzimuth = controls.getAzimuthalAngle();
    });
    controls.addEventListener("end", () => {
      // Toque que só rolou a página não girou a modelo: retoma o giro automático.
      if (showcaseRef.current && Math.abs(controls.getAzimuthalAngle() - startAzimuth) < 0.03) {
        controls.autoRotate = true;
      }
    });

    // Luzes suaves: o ambiente já dá luz difusa, então a chave e o contorno ficam mais leves.
    scene.add(new THREE.HemisphereLight(0xfffaf3, 0x7d7165, 0.14));
    const key = new THREE.DirectionalLight(0xfff3e4, 0.95);
    key.position.set(1.6, 2.8, 2.4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdde7ff, 0.18);
    fill.position.set(-2.4, 1.4, 1.2);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.5);
    rim.position.set(-0.8, 2.4, -2.8);
    scene.add(rim);

    // Piso de estúdio (concreto claro) sob o modelo
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(8, 64),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(mannequinMode ? "#2c2a27" : "#b7a897"), roughness: 0.96, metalness: 0 }),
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

    // Pele: textura MakeHuman (poros, marcas, rosto e mãos) tingida pelo tom escolhido.
    const bodyMaterial = new THREE.MeshPhysicalMaterial(
      mannequinMode
        ? {
            color: new THREE.Color("#f4f1ec"),
            roughness: 0.68,
            metalness: 0,
            clearcoat: 0.04,
            clearcoatRoughness: 0.8,
            sheen: 0.15,
            sheenRoughness: 0.7,
            sheenColor: new THREE.Color("#ffffff"),
            envMapIntensity: 0.35,
          }
        : {
            color: skinGain(initial.gender, initial.skinTone),
            roughness: 0.6,
            metalness: 0,
            clearcoat: 0.05,
            clearcoatRoughness: 0.6,
            sheen: 0.3,
            sheenRoughness: 0.55,
            sheenColor: new THREE.Color("#ffd9c2"),
            envMapIntensity: 0.25,
          },
    );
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

    // Cabelo com textura real (fios com transparência)
    const hairMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      roughness: 0.58,
      metalness: 0,
      side: THREE.DoubleSide,
      alphaTest: 0.25,
      envMapIntensity: 0.5,
    });
    const hairMesh = new THREE.Mesh(initialGeometries.hair, hairMaterial);
    hairMesh.name = "hair";
    hairMesh.raycast = () => {};
    scene.add(hairMesh);

    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffffff"),
      roughness: 0.2,
      metalness: 0,
      alphaTest: 0.5,
      envMapIntensity: 0.7,
    });
    const eyeMesh = new THREE.Mesh(eyeGeometry(initialGeometries.eyes), eyeMaterial);
    eyeMesh.name = "eyes";
    eyeMesh.renderOrder = 3;
    eyeMesh.raycast = () => {};
    scene.add(eyeMesh);

    const decalGroup = new THREE.Group();
    scene.add(decalGroup);

    // Texturas (pele, cabelo e olhos — todas CC0 do MakeHuman)
    if (mannequinMode) {
      // Boneca branca: cabelo branco (mantém o recorte dos fios) e olhos brancos, sem textura de pele.
      loadWhiteTexture(hairUrl(initial.gender))
        .then((tex) => {
          if (sceneRefs.current?.hairMaterial !== hairMaterial) {
            tex.dispose();
            return;
          }
          hairMaterial.map = tex;
          hairMaterial.color.set("#ffffff");
          hairMaterial.needsUpdate = true;
        })
        .catch(() => {});
      eyeMaterial.alphaTest = 0;
      eyeMaterial.needsUpdate = true;
    } else {
      loadTexture(skinUrl(initial.gender))
        .then((tex) => {
          if (sceneRefs.current?.bodyMaterial !== bodyMaterial) return;
          bodyMaterial.map = tex;
          bodyMaterial.needsUpdate = true;
        })
        .catch(() => {});
      loadTexture(hairUrl(initial.gender))
        .then((tex) => {
          if (sceneRefs.current?.hairMaterial !== hairMaterial) return;
          hairMaterial.map = tex;
          hairMaterial.needsUpdate = true;
        })
        .catch(() => {});
      loadTexture("/models/eye-brown.png")
        .then((tex) => {
          if (sceneRefs.current?.eyeMaterial !== eyeMaterial) return;
          eyeMaterial.map = tex;
          eyeMaterial.needsUpdate = true;
        })
        .catch(() => {});
    }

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
      shadow,
      backdrop,
      envTexture,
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
        const c = showcaseRef.current ? showcaseCamera(camera.aspect) : defaultCamera(camera.aspect);
        tweenTo(new THREE.Vector3(...c.target), new THREE.Vector3(...c.position));
        if (showcaseRef.current) controls.autoRotate = true;
      },
      focusTattoo(t: TattooFocus) {
        const view = tattooView(bodyMesh.geometry as THREE.BufferGeometry, t);
        if (view) {
          controls.autoRotate = false;
          tweenTo(view.target, view.position);
        }
      },
      exportPng(opts?: ExportPngOptions) {
        const width = Math.max(512, Math.min(4096, Math.round(opts?.width ?? 2048)));
        const transparent = opts?.transparent ?? false;
        const cssW = container.clientWidth || 640;
        const cssH = container.clientHeight || 560;
        const height = Math.max(1, Math.round((width * cssH) / cssW));
        const prevPR = renderer.getPixelRatio();
        const prevAspect = camera.aspect;
        const prevBackground = scene.background;
        const prevClearAlpha = renderer.getClearAlpha();
        const prevFog = scene.fog;
        const prevFloor = floor.visible;
        const prevShadow = shadow.visible;
        const prevShadowMap = hairMesh.visible;
        try {
          renderer.setPixelRatio(1);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          if (transparent) {
            scene.background = null;
            scene.fog = null;
            floor.visible = false;
            shadow.visible = false;
            renderer.setClearColor(0x000000, 0);
          }
          renderer.render(scene, camera);
          return renderer.domElement.toDataURL("image/png");
        } catch {
          return null;
        } finally {
          scene.background = prevBackground;
          scene.fog = prevFog;
          floor.visible = prevFloor;
          shadow.visible = prevShadow;
          hairMesh.visible = prevShadowMap;
          renderer.setClearColor(0x000000, prevClearAlpha);
          renderer.setPixelRatio(prevPR);
          renderer.setSize(cssW, cssH, false);
          camera.aspect = prevAspect;
          camera.updateProjectionMatrix();
          renderer.render(scene, camera);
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
      envTexture.dispose();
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

  /* Tom de pele, textura de pele e cabelo conforme gênero */
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !data) return;
    if (mannequinRef.current) return;
    const gender = body.gender;
    const gain = skinGain(gender, body.skinTone);
    refs.bodyMaterial.color.setRGB(gain.r, gain.g, gain.b);
    const skinPromise = loadTexture(skinUrl(gender));
    const hairPromise = loadTexture(hairUrl(gender));
    let alive = true;
    Promise.allSettled([skinPromise, hairPromise]).then(([skin, hair]) => {
      if (!alive || sceneRefs.current !== refs || bodyRef.current.gender !== gender) return;
      if (skin.status === "fulfilled" && refs.bodyMaterial.map !== skin.value) {
        refs.bodyMaterial.map = skin.value;
        refs.bodyMaterial.needsUpdate = true;
      }
      if (hair.status === "fulfilled" && refs.hairMaterial.map !== hair.value) {
        refs.hairMaterial.map = hair.value;
        refs.hairMaterial.needsUpdate = true;
      }
    });
    return () => {
      alive = false;
    };
  }, [body.gender, body.skinTone, data]);

  /* Reenquadra a câmera ao mudar gênero (a altura não mexe na câmera) */
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const c = showcaseRef.current ? showcaseCamera(refs.camera.aspect) : defaultCamera(refs.camera.aspect);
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
      const selectedNow = selectedRef.current;

      let textures: (THREE.Texture | null)[] = [];
      try {
        textures = await Promise.all(
          currentTattoos.map((t) => {
            if (selectedNow === t.id || mannequinRef.current) {
              // Selecionada: mistura normal com brilho cobre, para destacar a camada ativa.
              // Boneca branca: arte original com fundo transparente (sem a textura de tinta multiplicada).
              return loadTexture(t.assetUrl).catch(() => null);
            }
            return buildInkTexture(t.assetUrl, t.opacity).catch(() => null);
          }),
        );
      } catch {
        textures = currentTattoos.map(() => null);
      }
      if (buildId !== decalBuildRef.current) {
        textures.forEach((tex, i) => {
          if (tex && currentTattoos[i]?.id !== selectedNow && !mannequinRef.current) tex.dispose();
        });
        return;
      }

      // Limpa decalques antigos (e texturas de tinta próprias de cada rebuild)
      for (const child of [...decalGroup.children]) {
        decalGroup.remove(child);
        const mesh = child as THREE.Mesh;
        mesh.geometry.dispose();
        const oldMat = mesh.material as THREE.MeshStandardMaterial;
        if (mesh.userData.ownTexture) oldMat.map?.dispose();
        oldMat.dispose();
      }

      const geo = bodyMesh.geometry as THREE.BufferGeometry;
      const padFactor = 1 - 2 * INK_PAD;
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
        // Caixa de projeção maior que a arte (1,6× + margem) para a tatuagem acompanhar
        // a curva do braço/perna sem ser cortada nas laterais.
        const boxW = (w * INK_WRAP) / padFactor;
        const boxH = (h * INK_WRAP) / padFactor;
        const depth = Math.max(0.12, Math.max(w, h) * 1.1);

        let decalGeo: THREE.BufferGeometry;
        try {
          decalGeo = new DecalGeometry(bodyMesh, anchor.position, euler, new THREE.Vector3(boxW, boxH, depth));
        } catch {
          return;
        }
        if (!decalGeo.attributes.position || decalGeo.attributes.position.count === 0) {
          decalGeo.dispose();
          return;
        }

        const isSelected = selectedNow === t.id;
        let mat: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
        let ownTexture = !isSelected;
        if (!isSelected && mannequinRef.current) {
          // Boneca branca: arte transparente aplicada direto na superfície, sem caixa de fundo.
          const map = tex.clone();
          map.needsUpdate = true;
          map.wrapS = THREE.ClampToEdgeWrapping;
          map.wrapT = THREE.ClampToEdgeWrapping;
          const rep = INK_WRAP / padFactor;
          map.repeat.set(rep, rep);
          map.offset.set((1 - rep) / 2, (1 - rep) / 2);
          mat = new THREE.MeshBasicMaterial({
            map,
            transparent: true,
            opacity: Math.min(1, Math.max(0.05, t.opacity)),
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
            toneMapped: false,
          });
          ownTexture = true;
        } else if (isSelected) {
          // Textura original (com alpha) sobre a caixa aumentada: repete na mesma proporção da arte.
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          const rep = INK_WRAP / padFactor;
          tex.repeat.set(rep, rep);
          tex.offset.set((1 - rep) / 2, (1 - rep) / 2);
          tex.needsUpdate = true;
          mat = new THREE.MeshStandardMaterial({
            map: tex,
            transparent: true,
            opacity: Math.min(1, Math.max(0.05, t.opacity)),
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
            roughness: 0.85,
            metalness: 0,
            emissive: new THREE.Color("#e0a35a"),
            emissiveMap: tex,
            emissiveIntensity: 0.14,
          });
        } else {
          // Tinta multiplicada pela pele: o branco da arte não muda a pele; a tinta escurece sombra e poros.
          // Material sem luz (Basic): o branco do fundo é exatamente 1.0 e não clareia a pele.
          mat = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity: 1,
            blending: THREE.MultiplyBlending,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
            toneMapped: false,
          });
        }
        const mesh = new THREE.Mesh(decalGeo, mat);
        mesh.userData.ownTexture = ownTexture;
        mesh.renderOrder = 2;
        mesh.raycast = () => {};
        decalGroup.add(mesh);
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [bodyKey, decalKey, data]);

  return (
    <div
      ref={containerRef}
      className={`relative ${className ?? "h-full w-full"}`}
      style={{ background: mannequin ? "#1a1917" : STAGE_BG }}
    >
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
