/**
 * Reads a source model into parts (M8): every triangle primitive under a variant's node,
 * with its node's world transform baked in (normals by the inverse transpose, so a scaled
 * node keeps them perpendicular), grouped by material.
 */
import type { Document, Material, Node, Primitive } from "@gltf-transform/core";
import type { Part } from "./model-geometry.ts";

export interface MaterialPart extends Part {
  /** Linear red, green and blue per vertex, multiplying the texture (authored models). */
  readonly colors?: Float32Array | undefined;
  readonly material: Material | null;
}

type Mat4 = readonly number[];
type Vec3 = [number, number, number];
type Nine = [number, number, number, number, number, number, number, number, number];

const el = (m: Mat4, k: number): number => m[k] ?? 0;

/** The column-major matrix times (v, w): w = 1 moves a point, w = 0 only turns a direction. */
const apply = (m: Mat4, v: readonly number[], w: number): Vec3 => {
  const [x = 0, y = 0, z = 0] = v;
  const row = (r: number): number =>
    el(m, r) * x + el(m, r + 4) * y + el(m, r + 8) * z + el(m, r + 12) * w;
  return [row(0), row(1), row(2)];
};

/** The inverse transpose of the matrix's 3 × 3 corner, as a 4 × 4 without translation. */
const normalMatrix = (m: Mat4): Mat4 => {
  const [a, b, c, d, e, f, g, h, i] = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((k) => el(m, k)) as Nine;
  const [A, B, C] = [e * i - f * h, -(d * i - f * g), d * h - e * g];
  const det = a * A + b * B + c * C || 1;
  const inv = [
    [A, -(b * i - c * h), b * f - c * e],
    [B, a * i - c * g, -(a * f - c * d)],
    [C, -(a * h - b * g), a * e - b * d],
  ];
  // inv is row-major (inverse); its transpose in column-major is the same numbers row by row.
  return [...inv.flatMap((row) => [...row.map((v) => v / det), 0]), 0, 0, 0, 1];
};

type Accessor = NonNullable<ReturnType<Primitive["getAttribute"]>>;

/** Every element of an accessor through `map`, packed `size` numbers apiece. */
const packed = (
  accessor: Accessor | null,
  size: number,
  map: (element: number[]) => readonly number[],
): Float32Array | undefined => {
  if (accessor === null) return undefined;
  const count = accessor.getCount();
  const out = new Float32Array(count * size);
  const element: number[] = [];
  for (let v = 0; v < count; v += 1)
    out.set(map(accessor.getElement(v, element)).slice(0, size), v * size);
  return out;
};

const unit = (n: Vec3): Vec3 => {
  const length = Math.hypot(...n) || 1;
  return [n[0] / length, n[1] / length, n[2] / length];
};

const readPrimitive = (prim: Primitive, world: Mat4): MaterialPart | undefined => {
  const position = prim.getAttribute("POSITION");
  if (position === null || prim.getMode() !== 4) return undefined;
  const nm = normalMatrix(world);
  const positions = packed(position, 3, (p) => apply(world, p, 1)) ?? new Float32Array();
  const normals = packed(prim.getAttribute("NORMAL"), 3, (n) => unit(apply(nm, n, 0)));
  const uvs = packed(prim.getAttribute("TEXCOORD_0"), 2, (uv) => uv);
  const colors = packed(prim.getAttribute("COLOR_0"), 3, (c) => c);
  const count = position.getCount();
  const index = prim.getIndices();
  const indices =
    index === null
      ? Uint32Array.from({ length: count }, (_, i) => i)
      : Uint32Array.from({ length: index.getCount() }, (_, i) => index.getScalar(i));
  return { positions, normals, uvs, colors, indices, material: prim.getMaterial() };
};

/** Every primitive under `root` (itself included), world transforms baked in. */
export const partsOf = (root: Node): MaterialPart[] => {
  const out: MaterialPart[] = [];
  root.traverse((node) => {
    const mesh = node.getMesh();
    if (mesh === null) return;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const part = readPrimitive(prim, world);
      if (part !== undefined && part.indices.length >= 3) out.push(part);
    }
  });
  return out;
};

/** One attribute of every part end to end; none when a part lacks it. */
const joined = (arrays: readonly (Float32Array | undefined)[]): Float32Array | undefined => {
  const all = arrays.flatMap((a) => a ?? []);
  if (all.length < arrays.length) return undefined;
  const out = new Float32Array(all.reduce((n, a) => n + a.length, 0));
  let at = 0;
  for (const a of all) {
    out.set(a, at);
    at += a.length;
  }
  return out;
};

/** Joins the parts of one material into one (fewer draw calls, simpler levels of detail). */
export const byMaterial = (parts: readonly MaterialPart[]): MaterialPart[] => {
  const groups = new Map<Material | null, MaterialPart[]>();
  for (const part of parts) groups.set(part.material, [...(groups.get(part.material) ?? []), part]);
  return [...groups.entries()].map(([material, list]) => {
    const indices = new Uint32Array(list.reduce((n, p) => n + p.indices.length, 0));
    let [v, i] = [0, 0];
    for (const p of list) {
      indices.set(
        p.indices.map((x) => x + v),
        i,
      );
      v += p.positions.length / 3;
      i += p.indices.length;
    }
    return {
      material,
      positions: joined(list.map((p) => p.positions)) ?? new Float32Array(),
      normals: joined(list.map((p) => p.normals)),
      uvs: joined(list.map((p) => p.uvs)),
      colors: joined(list.map((p) => p.colors)),
      indices,
    };
  });
};

/** The nodes a model's variants come from: the scene's top nodes (or the ones named). */
export const variantRoots = (doc: Document, names: readonly string[] | undefined): Node[] => {
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  const top = scene?.listChildren() ?? [];
  return names === undefined ? top : top.filter((n) => names.includes(n.getName()));
};
