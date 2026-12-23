/**
 * Contour lines (curvas de nível) of a TIN by "marching triangles": each triangle is a flat
 * plane, so a horizontal plane at height h cuts it along one straight segment, from the point
 * where h is crossed on one edge to where it is crossed on another (found by linear
 * interpolation along each edge). Joined over all triangles, the segments are the contour.
 */
import { vec2, type Vec2 } from "@grafita/core";
import type { Point3, Tin } from "./tin.ts";

export interface ContourSegment {
  readonly z: number;
  readonly a: Vec2;
  readonly b: Vec2;
  /** Every fifth contour (z a multiple of five intervals) is drawn heavier. */
  readonly major: boolean;
}

/** Stops a near-flat interval over a tall surface from producing millions of segments. */
export const MAX_CONTOUR_SEGMENTS = 100_000;

const crossing = (p: Point3, q: Point3, h: number): Vec2 | undefined => {
  if (p.z >= h === q.z >= h) return undefined;
  const t = (h - p.z) / (q.z - p.z);
  return vec2(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
};

const cut = (corners: readonly Point3[], h: number): readonly Vec2[] => {
  const [a, b, c] = corners as [Point3, Point3, Point3];
  return [crossing(a, b, h), crossing(b, c, h), crossing(c, a, h)].filter(
    (v): v is Vec2 => v !== undefined,
  );
};

const cornersOf = (tin: Tin, i: number): readonly Point3[] =>
  [tin.triangles[i], tin.triangles[i + 1], tin.triangles[i + 2]].map(
    (k) => tin.points[k ?? 0] ?? { x: 0, y: 0, z: 0 },
  );

/** The contour segments every `interval` (heights that are multiples of it). */
export const contourSegments = (tin: Tin, interval: number): readonly ContourSegment[] => {
  const out: ContourSegment[] = [];
  if (!(interval > 0)) return out;
  for (let i = 0; i + 2 < tin.triangles.length; i += 3) {
    const corners = cornersOf(tin, i);
    const zs = corners.map((p) => p.z);
    const last = Math.floor(Math.max(...zs) / interval);
    for (let k = Math.ceil(Math.min(...zs) / interval); k <= last; k += 1) {
      if (out.length >= MAX_CONTOUR_SEGMENTS) return out;
      const [a, b] = cut(corners, k * interval);
      // A plane through one corner only touches it: no segment.
      if (a === undefined || b === undefined || Math.hypot(a.x - b.x, a.y - b.y) < 1e-6) continue;
      out.push({ z: k * interval, a, b, major: k % 5 === 0 });
    }
  }
  return out;
};
