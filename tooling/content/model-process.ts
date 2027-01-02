/**
 * Builds a model file from a source model (M8, ADR-062):
 *
 * 1. Each variant (a set's plants side by side, or the whole model) is read into one part per
 *    material, transforms baked in, centred on its footprint with its base at y = 0, scaled to
 *    the curated height when the source's scale is odd.
 * 2. Three levels of detail per variant: the closest within the triangle budget, then about a
 *    quarter and a sixteenth of it (thinned foliage, simplified surfaces).
 * 3. The file holds one node per variant and level, `v<variant>-lod<level>`, sharing the
 *    materials; textures become WebP no larger than `textureMax` pixels.
 * 4. The catalog gets each variant's size, footprint outline (mm, plan axes: x east, y north,
 *    glTF's −z) and triangle counts.
 */
import type { Document, Material, Node } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import type { ModelVariant } from "../../packages/content/src/catalog-schema.ts";
import { decodeImage, encodeWebp, fitWithin } from "./codecs.ts";
import { coarseHull, simplify, thin, triangles, weld, type Part } from "./model-geometry.ts";
import { byMaterial, partsOf, variantRoots, type MaterialPart } from "./model-read.ts";
import { markQuantized, quantizedNode } from "./model-quantize.ts";

export interface ProcessOptions {
  readonly nodes: readonly string[] | undefined;
  readonly split: boolean;
  /** Tallest variant's height in mm; the source's scale when absent. */
  readonly height: number | undefined;
  readonly budget: number;
  readonly textureMax: number;
  /** The three levels as drawn by hand (authored-model.ts); nothing is reduced. */
  readonly levels?: readonly (readonly MaterialPart[])[] | undefined;
}

const FOLIAGE = /leaf|leaves|foliage|frond|petal|grass|flower|needle|blade/i;

const isFoliage = (material: Material | null): boolean =>
  material !== null && (material.getAlphaMode() !== "OPAQUE" || FOLIAGE.test(material.getName()));

type Box = { min: [number, number, number]; max: [number, number, number] };

const boxOf = (parts: readonly Part[]): Box => {
  const box: Box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const p of parts)
    for (let i = 0; i < p.positions.length; i += 3)
      for (let c = 0; c < 3; c += 1) {
        const v = p.positions[i + c] ?? 0;
        box.min[c] = Math.min(box.min[c] ?? v, v);
        box.max[c] = Math.max(box.max[c] ?? v, v);
      }
  return box;
};

/** Moves the parts so the centre of `box` is at x = z = 0 and its base at y = 0; scales. */
const placed = (
  parts: readonly MaterialPart[],
  scale: number,
  box: Box = boxOf(parts),
): MaterialPart[] => {
  const centre = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  return parts.map((p) => ({
    ...p,
    positions: p.positions.map((v, i) => (v - (centre[i % 3] ?? 0)) * scale),
  }));
};

/** A part reduced to about `target` triangles, by thinning or simplifying. */
const reduced = (part: MaterialPart, target: number): MaterialPart => {
  const have = triangles(part);
  if (have <= target) return part;
  const next = isFoliage(part.material)
    ? thin(part, Math.max(0.02, target / have))
    : simplify(part, target);
  return { ...next, material: part.material };
};

/** One level: the budget shared out in proportion to each part's triangles. */
const level = (parts: readonly MaterialPart[], budget: number): MaterialPart[] => {
  const total = parts.reduce((n, p) => n + triangles(p), 0);
  return parts
    .map((p) => reduced(p, Math.max(4, Math.round((budget * triangles(p)) / Math.max(1, total)))))
    .filter((p) => p.indices.length >= 3);
};

export const levelsOf = (parts: readonly MaterialPart[], budget: number): MaterialPart[][] => {
  const lod0 = level(
    parts.map((p) => ({ ...weld(p), material: p.material })),
    budget,
  );
  const count = lod0.reduce((n, p) => n + triangles(p), 0);
  return [lod0, level(lod0, Math.max(120, count / 4)), level(lod0, Math.max(40, count / 16))];
};

const variantInfo = (node: string, levels: readonly MaterialPart[][]): ModelVariant => {
  const box = boxOf(levels[0] ?? []);
  const points: [number, number][] = [];
  for (const p of levels[0] ?? [])
    for (let i = 0; i < p.positions.length; i += 3 * 3)
      points.push([(p.positions[i] ?? 0) * 1000, -(p.positions[i + 2] ?? 0) * 1000]);
  const mm = (c: number): number =>
    Math.max(1, Math.round(((box.max[c] ?? 0) - (box.min[c] ?? 0)) * 1000));
  const count = (k: number): number => (levels[k] ?? []).reduce((n, p) => n + triangles(p), 0);
  return {
    node,
    size: [mm(0), mm(2), mm(1)],
    outline: coarseHull(points, 32).map(
      ([x, y]) => [Math.round(x), Math.round(y)] as [number, number],
    ),
    triangles: [count(0), count(1), count(2)],
  };
};

const writeNode = (doc: Document, name: string, parts: readonly MaterialPart[]): Node => {
  const buffer =
    doc
      .getRoot()
      .listBuffers()
      .find((b) => b.getName() === "content") ?? doc.createBuffer("content");
  return quantizedNode(doc, name, parts, buffer);
};

const drop = (list: readonly { dispose: () => void }[]): void => {
  for (const item of list) item.dispose();
};

/** Drops everything of the source's graph that the new nodes do not use. */
const prune = (doc: Document, keep: ReadonlySet<Node>): void => {
  const root = doc.getRoot();
  const meshes = new Set([...keep].map((n) => n.getMesh()));
  const accessors = new Set(
    [...meshes].flatMap(
      (m) => m?.listPrimitives().flatMap((p) => [...p.listAttributes(), p.getIndices()]) ?? [],
    ),
  );
  drop(root.listAnimations());
  drop(root.listSkins());
  drop(root.listNodes().filter((n) => !keep.has(n)));
  drop(root.listMeshes().filter((m) => !meshes.has(m)));
  drop(root.listAccessors().filter((a) => !accessors.has(a)));
  drop(root.listBuffers().filter((b) => b.getName() !== "content"));
  drop(root.listMaterials().filter((m) => m.listParents().length <= 1));
  drop(root.listTextures().filter((t) => t.listParents().length <= 1));
};

/** Every texture as WebP within `max` pixels; colour keeps alpha where a material cuts out. */
const webpTextures = async (doc: Document, max: number): Promise<void> => {
  const materials = doc.getRoot().listMaterials();
  const alpha = new Set(
    materials.filter((m) => m.getAlphaMode() !== "OPAQUE").map((m) => m.getBaseColorTexture()),
  );
  const normals = new Set(materials.map((m) => m.getNormalTexture()));
  for (const m of materials) m.getOcclusionTextureInfo()?.setTexCoord(0);
  for (const [i, texture] of doc.getRoot().listTextures().entries()) {
    const image = texture.getImage();
    if (image === null) continue;
    const pixels = fitWithin(await decodeImage(image), max);
    const quality = normals.has(texture) ? 85 : 80;
    texture.setImage(await encodeWebp(pixels, { quality, alpha: alpha.has(texture) }));
    texture.setMimeType("image/webp").setURI(`t${String(i)}.webp`);
  }
  doc.createExtension(EXTTextureWebP).setRequired(true);
};

/** Each variant's three levels, in place: as authored, or reduced from the source. */
const variantLevels = (doc: Document, options: ProcessOptions): MaterialPart[][][] => {
  if (options.levels !== undefined) {
    // Every level stands where the closest one does, so nothing jumps when they change.
    const box = boxOf(options.levels[0] ?? []);
    return [options.levels.map((parts) => placed(parts, 1, box))];
  }
  const roots = variantRoots(doc, options.nodes);
  const sets = options.split
    ? roots.map((r) => byMaterial(partsOf(r)))
    : [byMaterial(roots.flatMap(partsOf))];
  const variants = sets.filter((s) => s.length > 0).slice(0, 12);
  if (variants.length === 0) throw new Error("the model has no triangles");
  const tallest = Math.max(...variants.map((v) => boxOf(v).max[1] - boxOf(v).min[1]));
  const scale = options.height === undefined ? 1 : options.height / 1000 / tallest;
  // A set's plants share the budget a little: two keep all of it, eight half each.
  const budget = options.budget / Math.sqrt(Math.max(1, variants.length / 2));
  return variants.map((parts) => levelsOf(placed(parts, scale), budget));
};

export const processModel = async (
  doc: Document,
  options: ProcessOptions,
): Promise<ModelVariant[]> => {
  const scene = doc.getRoot().getDefaultScene() ?? doc.createScene();
  const keep = new Set<Node>();
  const info = variantLevels(doc, options).map((levels, v) => {
    levels.forEach((lod, k) => {
      const node = writeNode(doc, `v${String(v)}-lod${String(k)}`, lod);
      scene.addChild(node);
      keep.add(node);
    });
    return variantInfo(`v${String(v)}`, levels);
  });
  prune(doc, keep);
  markQuantized(doc);
  await webpTextures(doc, options.textureMax);
  return info;
};
