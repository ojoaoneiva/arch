/**
 * Plain polygon operations in the plan (mm). A polygon is a closed ring of points, with no
 * repeated last point.
 *
 * Geometry notes:
 * - Area and point-in-polygon come from hatch.ts (shoelace formula and even-odd crossings).
 * - Clipping by a half-plane (Sutherland–Hodgman): walk the ring, keep the points on the kept
 *   side and add the crossing point wherever an edge crosses the boundary line.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { insidePolygon, signedArea } from "../hatch/hatch.ts";

export type Ring = readonly Vec2[];

export const area = (ring: Ring): number => Math.abs(signedArea(ring));

export const pointInRing = (p: Vec2, ring: Ring): boolean => insidePolygon(ring, p);

/** The part of `ring` where (p − origin)·normal ≥ offset. */
export const clipHalfPlane = (ring: Ring, origin: Vec2, normal: Vec2, offset: number): Ring => {
  const side = (p: Vec2): number =>
    (p.x - origin.x) * normal.x + (p.y - origin.y) * normal.y - offset;
  const out: Vec2[] = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as Vec2;
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push(vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    }
  });
  return out;
};

/** A stretch along a unit direction: from `origin` + from·dir to `origin` + to·dir. */
export interface Band {
  readonly origin: Vec2;
  readonly dir: Vec2;
  readonly from: number;
  readonly to: number;
}

/** The part of `ring` inside the band, measured along its direction. */
export const clipBand = (ring: Ring, band: Band): Ring => {
  const kept = clipHalfPlane(ring, band.origin, band.dir, band.from);
  return clipHalfPlane(kept, band.origin, vec2(-band.dir.x, -band.dir.y), -band.to);
};

export const centroid = (ring: Ring): Vec2 => {
  const a = signedArea(ring);
  if (Math.abs(a) < 1e-9) {
    const n = Math.max(ring.length, 1);
    return vec2(ring.reduce((s, p) => s + p.x, 0) / n, ring.reduce((s, p) => s + p.y, 0) / n);
  }
  let cx = 0;
  let cy = 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length] as Vec2;
    const f = p.x * q.y - q.x * p.y;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  });
  return vec2(cx / (6 * a), cy / (6 * a));
};
