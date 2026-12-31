/**
 * Triangle meshes for the 3D view (M2.7). Flat faces are triangulated with earcut (ISC);
 * a prism is a polygon extruded between two heights: bottom, top and one quad per edge.
 * Positions are millimetres, Z up; every triangle is listed counter-clockwise seen from outside.
 */
import earcut from "earcut";
import type { Vec2 } from "@grafita/core";
import { signedArea } from "../hatch/hatch.ts";
import type { Ring } from "./polygon.ts";

export interface Mesh {
  /** x, y, z of each vertex. */
  readonly positions: readonly number[];
  /** Three vertex indices per triangle. */
  readonly indices: readonly number[];
}

export const EMPTY_MESH: Mesh = { positions: [], indices: [] };

/** Triangles of a ring with optional holes, as indices into the concatenated points. */
export const triangulate = (outer: Ring, holes: readonly Ring[] = []): readonly number[] => {
  const flat: number[] = [];
  const holeStarts: number[] = [];
  for (const p of outer) flat.push(p.x, p.y);
  for (const hole of holes) {
    holeStarts.push(flat.length / 2);
    for (const p of hole) flat.push(p.x, p.y);
  }
  return earcut(flat, holeStarts.length > 0 ? holeStarts : undefined, 2);
};

const ccw = (ring: Ring): Ring => (signedArea(ring) >= 0 ? ring : [...ring].reverse());

/** `ring` extruded from z0 up to z1 (z1 > z0). */
export const extrude = (ring: Ring, z0: number, z1: number): Mesh => {
  const outline = ccw(ring);
  const n = outline.length;
  if (n < 3 || z1 <= z0) return EMPTY_MESH;
  const positions: number[] = [];
  for (const p of outline) positions.push(p.x, p.y, z0);
  for (const p of outline) positions.push(p.x, p.y, z1);
  const indices: number[] = [];
  const caps = triangulate(outline);
  for (let i = 0; i < caps.length; i += 3) {
    const [a, b, c] = [caps[i] as number, caps[i + 1] as number, caps[i + 2] as number];
    indices.push(a, c, b, a + n, b + n, c + n);
  }
  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    indices.push(i, j, j + n, i, j + n, i + n);
  }
  return { positions, indices };
};

/** One mesh from several, re-indexing each part. */
export const mergeMeshes = (meshes: readonly Mesh[]): Mesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const mesh of meshes) {
    const base = positions.length / 3;
    for (const value of mesh.positions) positions.push(value);
    for (const index of mesh.indices) indices.push(index + base);
  }
  return { positions, indices };
};

/** A box with its base centred at `center`, rotated by `rotation` around Z. */
export const box = (
  center: Vec2,
  size: { readonly x: number; readonly y: number; readonly z0: number; readonly z1: number },
  rotation = 0,
): Mesh => {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const corners: [number, number][] = [
    [-size.x / 2, -size.y / 2],
    [size.x / 2, -size.y / 2],
    [size.x / 2, size.y / 2],
    [-size.x / 2, size.y / 2],
  ];
  const ring = corners.map(([x, y]) => ({
    x: center.x + x * c - y * s,
    y: center.y + x * s + y * c,
  }));
  return extrude(ring, size.z0, size.z1);
};
