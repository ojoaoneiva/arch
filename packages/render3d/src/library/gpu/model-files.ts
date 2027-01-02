/// <reference lib="dom" />
/**
 * The library's model files in memory (M8, ADR-062): each glTF binary is read once, split into
 * its variants and levels of detail (nodes `v<variant>-lod<level>`), its quantized integers
 * (KHR_mesh_quantization) turned back into floats in metres, and kept while a view uses it.
 *
 * - Plants that sway get node materials whose vertices the wind moves on the GPU (wind.ts).
 * - An imported model has no such nodes: the whole scene is its only variant and level,
 *   centred on its footprint with its base at zero, as its plan outline was at import.
 * - Memory: each file counts its users; unused files stay a little (a cut or a quality change
 *   builds the scene again at once) and the oldest beyond `KEPT` are freed with their
 *   geometry, materials and textures.
 * - Textures inside the files are decoded away from the main thread (bitmap-images.ts).
 */
import {
  Box3,
  BufferAttribute,
  type BufferGeometry,
  type Material,
  Mesh,
  type Object3D,
  type Texture,
  Vector3,
} from "three";
import { MeshStandardNodeMaterial } from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { swaying } from "../../realistic/gpu/wind.ts";
import { crownNormals, foliageLook } from "../../realistic/gpu/foliage-light.ts";
import { closeImage, glbBitmaps } from "./bitmap-images.ts";

export interface ModelPart {
  readonly geometry: BufferGeometry;
  readonly material: Material;
}

/** The three levels of detail of a variant, closest first. */
export type ModelLevels = readonly [
  readonly ModelPart[],
  readonly ModelPart[],
  readonly ModelPart[],
];

export interface LoadedModel {
  readonly variants: readonly ModelLevels[];
}

export type ModelSource = { readonly url: string } | { readonly data: Uint8Array };

const LEVEL = /^v(\d{1,2})-lod([0-2])$/;
const FOLIAGE = /leaf|leaves|foliage|frond|petal|grass|flower|needle|blade|leaflet/i;

/** Every attribute as plain floats (quantized integers read back to their values). */
const floats = (geometry: BufferGeometry): BufferGeometry => {
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    if (attribute.array instanceof Float32Array) continue;
    const { count, itemSize } = attribute;
    const out = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i += 1)
      for (let c = 0; c < itemSize; c += 1) out[i * itemSize + c] = attribute.getComponent(i, c);
    geometry.setAttribute(name, new BufferAttribute(out, itemSize));
  }
  return geometry;
};

const isMesh = (o: Object3D): o is Mesh<BufferGeometry, Material> => o instanceof Mesh;

const partsOf = (object: Object3D): ModelPart[] => {
  object.updateMatrixWorld(true);
  const parts: ModelPart[] = [];
  object.traverse((o) => {
    if (!isMesh(o)) return;
    const geometry = floats(o.geometry.clone()).applyMatrix4(o.matrixWorld);
    parts.push({ geometry, material: o.material });
  });
  return parts;
};

/** An imported model's parts, centred on their footprint, base at zero. */
const centred = (parts: readonly ModelPart[]): readonly ModelPart[] => {
  const box = new Box3();
  parts.forEach((p) => {
    p.geometry.computeBoundingBox();
    if (p.geometry.boundingBox !== null) box.union(p.geometry.boundingBox);
  });
  const centre = box.getCenter(new Vector3());
  parts.forEach((p) => p.geometry.translate(-centre.x, -box.min.y, -centre.z));
  return parts;
};

const levelsOf = (scene: Object3D): ModelLevels[] => {
  const variants: ModelPart[][][] = [];
  for (const node of scene.children) {
    const match = LEVEL.exec(node.name);
    if (match === null) continue;
    const [v, k] = [Number(match[1]), Number(match[2])];
    const levels = (variants[v] ??= [[], [], []]);
    levels[k] = partsOf(node);
  }
  const found = variants.filter((levels) => levels.length > 0) as unknown as ModelLevels[];
  if (found.length > 0) return found;
  const whole = centred(partsOf(scene));
  return [[whole, whole, whole]];
};

/** What a material keeps when another stands in for it. */
export const MATERIAL_KEYS = [
  "map",
  "normalMap",
  "normalScale",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
  "emissive",
  "color",
  "roughness",
  "metalness",
  "alphaTest",
  "transparent",
  "opacity",
  "side",
  "vertexColors",
] as const;

/** A material the wind moves: the same maps and values on a node material. */
const swayingMaterial = (material: Material, height: number, wind: number): Material => {
  const source = material as unknown as Record<string, unknown>;
  const values = Object.fromEntries(
    MATERIAL_KEYS.filter((k) => source[k] !== undefined && source[k] !== null).map((k) => [
      k,
      source[k],
    ]),
  );
  const node = new MeshStandardNodeMaterial(values);
  const leafy = isLeafy(material);
  node.positionNode = swaying(height, height * wind, leafy);
  if (leafy) foliageLook(node);
  material.dispose();
  return node;
};

const isLeafy = (material: Material): boolean =>
  material.alphaTest > 0 || FOLIAGE.test(material.name);

/** Each level's leaves bent into one crown (foliage-light.ts); a geometry only once. */
const leafCrowns = (variants: readonly ModelLevels[]): void => {
  const done = new Set<BufferGeometry>();
  for (const parts of variants.flat()) {
    const leaves = parts.filter((p) => isLeafy(p.material) && !done.has(p.geometry));
    leaves.forEach((p) => done.add(p.geometry));
    if (leaves.length > 0) crownNormals(leaves.map((p) => p.geometry));
  }
};

const withWind = (variants: readonly ModelLevels[], wind: number): readonly ModelLevels[] => {
  leafCrowns(variants);
  const made = new Map<Material, Material>();
  return variants.map((levels) => {
    const box = new Box3();
    levels[0].forEach((p) => {
      p.geometry.computeBoundingBox();
      if (p.geometry.boundingBox !== null) box.union(p.geometry.boundingBox);
    });
    const height = Math.max(0.1, box.max.y);
    return levels.map((parts) =>
      parts.map((p) => {
        const material = made.get(p.material) ?? swayingMaterial(p.material, height, wind);
        made.set(p.material, material);
        return { geometry: p.geometry, material };
      }),
    ) as unknown as ModelLevels;
  });
};

const read = async (source: ModelSource): Promise<Object3D> => {
  const loader = new GLTFLoader().register(glbBitmaps);
  if ("url" in source) return (await loader.loadAsync(source.url)).scene;
  const buffer = source.data.slice().buffer;
  return (await loader.parseAsync(buffer, "")).scene;
};

const load = async (source: ModelSource, wind: number | undefined): Promise<LoadedModel> => {
  const variants = levelsOf(await read(source));
  return { variants: wind === undefined ? variants : withWind(variants, wind) };
};

interface Kept {
  readonly loading: Promise<LoadedModel>;
  users: number;
}

/** Files kept in memory with no view using them. */
const KEPT = 24;
const FILES = new Map<string, Kept>();

const free = (model: LoadedModel): void => {
  const materials = new Set<Material>();
  for (const levels of model.variants)
    for (const parts of levels)
      for (const p of parts) {
        p.geometry.dispose();
        materials.add(p.material);
      }
  materials.forEach((m) => {
    const values = m as unknown as Record<string, { isTexture?: boolean; dispose?: () => void }>;
    for (const key of MATERIAL_KEYS) {
      const value = values[key];
      if (value?.isTexture !== true) continue;
      closeImage(value as unknown as Texture);
      value.dispose?.();
    }
    m.dispose();
  });
};

const trim = (): void => {
  const idle = [...FILES.entries()].filter(([, kept]) => kept.users === 0);
  for (const [key, kept] of idle.slice(0, Math.max(0, idle.length - KEPT))) {
    FILES.delete(key);
    void kept.loading.then(free, () => undefined);
  }
};

/** A model for a view; call `releaseModel` with the same key when the view lets it go. */
export const acquireModel = (
  key: string,
  source: ModelSource,
  wind: number | undefined,
): Promise<LoadedModel> => {
  const kept = FILES.get(key) ?? { loading: load(source, wind), users: 0 };
  kept.users += 1;
  FILES.delete(key);
  FILES.set(key, kept);
  kept.loading.catch(() => FILES.delete(key));
  return kept.loading;
};

export const releaseModel = (key: string): void => {
  const kept = FILES.get(key);
  if (kept === undefined) return;
  kept.users = Math.max(0, kept.users - 1);
  trim();
};
