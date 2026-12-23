/**
 * The topographic surface (M5.1, ADR-028) as a TIN, a triangulated irregular network: the
 * measured spots are joined into triangles by Delaunay triangulation (delaunator, ISC), the
 * triangulation that avoids thin slivers. Inside each triangle the ground is taken as the flat
 * plane through its three corners, which is what a contour drawn by hand also assumes.
 *
 * The lot corners join the spots, each at the height interpolated from the spots around it
 * (inverse-distance weighting: nearer spots count more), so the surface covers the whole lot.
 * Delaunay knows nothing of the boundary, so on a concave lot the triangles whose centre falls
 * outside are dropped.
 */
import Delaunator from "delaunator";
import type { Vec2 } from "@grafita/core";
import { pointInRing } from "../polygon/polygon.ts";
import type { Mesh } from "../polygon/mesh.ts";

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Tin {
  readonly points: readonly Point3[];
  /** Three point indices per triangle, counter-clockwise seen from above. */
  readonly triangles: readonly number[];
}

/** The height at `p` by inverse-distance weighting of `spots`; 0 without spots. */
export const interpolatedHeight = (spots: readonly Point3[], p: Vec2): number => {
  let weights = 0;
  let sum = 0;
  for (const s of spots) {
    const d2 = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
    if (d2 < 1e-6) return s.z;
    weights += 1 / d2;
    sum += s.z / d2;
  }
  return weights === 0 ? 0 : sum / weights;
};

const distinct = (points: readonly Point3[]): Point3[] => {
  const seen = new Set<string>();
  return points.filter((p) => {
    const key = `${String(Math.round(p.x))},${String(Math.round(p.y))}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

type Triangle = readonly [number, number, number];

const corner = (points: readonly Point3[], k: number): Point3 => points[k] as Point3;

/** The triangle counter-clockwise seen from above (so its normal points up in 3D). */
export const upwardTriangle = (points: readonly Point3[], tri: Triangle): Triangle => {
  const [a, b, c] = tri.map((k) => corner(points, k)) as [Point3, Point3, Point3];
  const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return cross >= 0 ? tri : [tri[0], tri[2], tri[1]];
};

/** The surface over `boundary` from `spots` (those outside the lot only shape the corners). */
export const terrainTin = (boundary: readonly Vec2[], spots: readonly Point3[]): Tin => {
  const corners = boundary.map((v) => ({ x: v.x, y: v.y, z: interpolatedHeight(spots, v) }));
  const inside = spots.filter((s) => pointInRing(s, boundary));
  const points = distinct([...corners, ...inside]);
  if (points.length < 3) return { points, triangles: [] };
  const raw = Delaunator.from(
    points,
    (p) => p.x,
    (p) => p.y,
  ).triangles;
  const triangles: number[] = [];
  for (let i = 0; i + 2 < raw.length; i += 3) {
    const tri: Triangle = [raw[i] as number, raw[i + 1] as number, raw[i + 2] as number];
    const [a, b, c] = tri.map((k) => corner(points, k)) as [Point3, Point3, Point3];
    const centre = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
    if (pointInRing(centre, boundary)) triangles.push(...upwardTriangle(points, tri));
  }
  return { points, triangles };
};

/** The lowest and highest point of the surface; [0, 0] when it is empty. */
export const tinRange = (tin: Tin): readonly [number, number] => {
  if (tin.points.length === 0) return [0, 0];
  const zs = tin.points.map((p) => p.z);
  return [Math.min(...zs), Math.max(...zs)];
};

/** The surface as a mesh for the 3D view. */
export const tinMesh = (tin: Tin): Mesh => ({
  positions: tin.points.flatMap((p) => [p.x, p.y, p.z]),
  indices: tin.triangles,
});
