/**
 * Point-to-segment queries in the plan (mm). Used for picking and, later, snapping.
 *
 * Geometry note: a segment AB is every point A + t·(B − A) with t in [0, 1]. The closest
 * point to P is the projection of P onto the infinite line, t = ((P − A)·(B − A)) / |B − A|²,
 * clamped to [0, 1] so it stays on the segment (t < 0 is before A, t > 1 is past B).
 */
import { add2, length2, sub2, vec2, type Vec2 } from "@grafita/core";

const dot2 = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;

export const closestPointOnSegment = (p: Vec2, a: Vec2, b: Vec2): Vec2 => {
  const ab = sub2(b, a);
  const lengthSquared = dot2(ab, ab);
  if (lengthSquared === 0) return a;
  const t = Math.min(1, Math.max(0, dot2(sub2(p, a), ab) / lengthSquared));
  return add2(a, vec2(ab.x * t, ab.y * t));
};

export const distanceToSegment = (p: Vec2, a: Vec2, b: Vec2): number =>
  length2(sub2(p, closestPointOnSegment(p, a, b)));

/**
 * Same as `distanceToSegment` on plain numbers, without allocating vectors: for hot loops such
 * as picking among tens of thousands of segments.
 */
export const segmentDistance = (p: Vec2, a: Vec2, b: Vec2): number => {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lengthSquared = abx * abx + aby * aby;
  const t =
    lengthSquared === 0
      ? 0
      : Math.min(1, Math.max(0, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lengthSquared));
  return Math.hypot(p.x - (a.x + abx * t), p.y - (a.y + aby * t));
};
