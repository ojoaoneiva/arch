/**
 * Where a glTF scene's meshes lie (M8, ADR-063), from their accessors' bounds: each node's
 * world matrix (its parents' matrices times its own, a 4×4 in glTF's column-major order, from
 * `matrix` or translation · rotation · scale), and the eight corners of each mesh's position
 * box carried through it. Cycles, missing nodes and trees deeper than the limit are refused.
 */
import type { Gltf, GltfNode } from "./gltf-schema.ts";

export type Matrix = readonly number[];
export type Corner = readonly [number, number, number];

const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

export const multiply = (a: Matrix, b: Matrix): number[] =>
  Array.from({ length: 16 }, (_, i) => {
    const [column, row] = [Math.floor(i / 4), i % 4];
    let sum = 0;
    for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + row] ?? 0) * (b[column * 4 + k] ?? 0);
    return sum;
  });

/** Translation · rotation (unit quaternion x, y, z, w) · scale, column-major. */
export const compose = (node: GltfNode): Matrix => {
  if (node.matrix !== undefined) return node.matrix;
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [x, y, z, w] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  return [
    (1 - 2 * (y * y + z * z)) * sx,
    2 * (x * y + z * w) * sx,
    2 * (x * z - y * w) * sx,
    0,
    2 * (x * y - z * w) * sy,
    (1 - 2 * (x * x + z * z)) * sy,
    2 * (y * z + x * w) * sy,
    0,
    2 * (x * z + y * w) * sz,
    2 * (y * z - x * w) * sz,
    (1 - 2 * (x * x + y * y)) * sz,
    0,
    tx,
    ty,
    tz,
    1,
  ];
};

export interface Placed {
  readonly node: GltfNode;
  readonly world: Matrix;
}

/** The default scene's nodes with their world matrices; undefined when the tree is broken. */
export const sceneNodes = (gltf: Gltf, depth: number): Placed[] | undefined => {
  const nodes = gltf.nodes ?? [];
  const roots = gltf.scenes?.[gltf.scene ?? 0]?.nodes ?? nodes.map((_, i) => i);
  const out: Placed[] = [];
  const seen = new Set<number>();
  const visit = (i: number, parent: Matrix, level: number): boolean => {
    const node = nodes[i];
    if (node === undefined || seen.has(i) || level > depth) return false;
    seen.add(i);
    const world = multiply(parent, compose(node));
    out.push({ node, world });
    return (node.children ?? []).every((c) => visit(c, world, level + 1));
  };
  return roots.every((r) => visit(r, IDENTITY, 0)) ? out : undefined;
};

const RANGE: Readonly<Record<number, number>> = {
  5120: 127,
  5121: 255,
  5122: 32_767,
  5123: 65_535,
};

/** An accessor's bounds as values (a normalized integer's bounds may be stored as integers). */
const bounds = (gltf: Gltf, accessor: number): [number[], number[]] | undefined => {
  const a = gltf.accessors?.[accessor];
  if (a?.min?.length !== 3 || a.max?.length !== 3) return undefined;
  const range = a.normalized === true ? (RANGE[a.componentType] ?? 1) : 1;
  const scaled = (v: readonly number[]) => v.map((x) => (Math.abs(x) > 1 ? x / range : x));
  return a.normalized === true ? [scaled(a.min), scaled(a.max)] : [a.min, a.max];
};

/** A column-major matrix times a point: row `r` is m[r], m[r + 4], m[r + 8] and m[r + 12]. */
const apply = (m: Matrix, [x, y, z]: Corner): Corner => {
  const row = (r: number): number =>
    (m[r] ?? 0) * x + (m[r + 4] ?? 0) * y + (m[r + 8] ?? 0) * z + (m[r + 12] ?? 0);
  return [row(0), row(1), row(2)];
};

const boxCorners = ([min, max]: [number[], number[]]): Corner[] =>
  [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [
    (k & 1 ? max[0] : min[0]) ?? 0,
    (k & 2 ? max[1] : min[1]) ?? 0,
    (k & 4 ? max[2] : min[2]) ?? 0,
  ]);

/** The corners of every mesh's position boxes, in the scene's frame. */
export const cornersOf = (gltf: Gltf, placed: readonly Placed[]): Corner[] =>
  placed.flatMap(({ node, world }) => {
    const mesh = node.mesh === undefined ? undefined : gltf.meshes?.[node.mesh];
    return (mesh?.primitives ?? []).flatMap((p) => {
      const position = p.attributes["POSITION"];
      const box = position === undefined ? undefined : bounds(gltf, position);
      return box === undefined ? [] : boxCorners(box).map((c) => apply(world, c));
    });
  });
