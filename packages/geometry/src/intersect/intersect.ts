/**
 * Intersections in the plan (mm), for snapping, trim and extend.
 *
 * Geometry notes:
 * - Two lines P + t·r and Q + u·s meet where P + t·r = Q + u·s. Crossing both sides with s
 *   (2D cross product a×b = a.x·b.y − a.y·b.x) gives t = ((Q − P)×s) / (r×s). When r×s = 0
 *   the lines are parallel. On segments, t and u must lie in [0, 1].
 * - A line P + t·d meets a circle |X − C| = R where |P − C + t·d|² = R², a quadratic in t.
 */
import { vec2, type Vec2 } from "@grafita/core";

const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;
const EPS = 1e-9;

export interface LineHit {
  readonly point: Vec2;
  /** Position along the first line: 0 at its start, 1 at its end. */
  readonly t: number;
  /** Position along the second line. */
  readonly u: number;
}

/** Where the infinite lines through (a1, a2) and (b1, b2) meet, or undefined when parallel. */
export const lineLineHit = (a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): LineHit | undefined => {
  const r = vec2(a2.x - a1.x, a2.y - a1.y);
  const s = vec2(b2.x - b1.x, b2.y - b1.y);
  const denominator = cross(r, s);
  if (Math.abs(denominator) < EPS * Math.hypot(r.x, r.y) * Math.hypot(s.x, s.y)) return undefined;
  const qp = vec2(b1.x - a1.x, b1.y - a1.y);
  const t = cross(qp, s) / denominator;
  const u = cross(qp, r) / denominator;
  return { point: vec2(a1.x + t * r.x, a1.y + t * r.y), t, u };
};

const within = (value: number): boolean => value >= -EPS && value <= 1 + EPS;

/** Crossing point of two segments, or undefined. */
export const segmentIntersection = (a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | undefined => {
  const hit = lineLineHit(a1, a2, b1, b2);
  return hit !== undefined && within(hit.t) && within(hit.u) ? hit.point : undefined;
};

/** Parameters t (along a1 → a2, unbounded) where the line meets the circle. */
export const lineCircleParameters = (
  a1: Vec2,
  a2: Vec2,
  center: Vec2,
  radius: number,
): readonly number[] => {
  const d = vec2(a2.x - a1.x, a2.y - a1.y);
  const f = vec2(a1.x - center.x, a1.y - center.y);
  const a = d.x * d.x + d.y * d.y;
  if (a < EPS) return [];
  const b = 2 * (f.x * d.x + f.y * d.y);
  const c = f.x * f.x + f.y * f.y - radius * radius;
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return [];
  const root = Math.sqrt(discriminant);
  return discriminant === 0 ? [-b / (2 * a)] : [(-b - root) / (2 * a), (-b + root) / (2 * a)];
};

const TAU = 2 * Math.PI;

/** Whether the direction of `point` from `center` lies within the arc's sweep. */
export const onArcSweep = (
  center: Vec2,
  startAngle: number,
  sweep: number,
  point: Vec2,
): boolean => {
  const angle = Math.atan2(point.y - center.y, point.x - center.x);
  const relative = (((angle - startAngle) % TAU) + TAU) % TAU;
  return relative <= sweep + 1e-9 || relative >= TAU - 1e-9;
};

/** Points where a segment crosses an arc (a circle has sweep 2π). */
export const segmentArcIntersections = (
  a1: Vec2,
  a2: Vec2,
  arc: {
    readonly center: Vec2;
    readonly radius: number;
    readonly startAngle: number;
    readonly sweep: number;
  },
): readonly Vec2[] =>
  lineCircleParameters(a1, a2, arc.center, arc.radius)
    .filter(within)
    .map((t) => vec2(a1.x + t * (a2.x - a1.x), a1.y + t * (a2.y - a1.y)))
    .filter((p) => arc.sweep >= TAU - 1e-9 || onArcSweep(arc.center, arc.startAngle, arc.sweep, p));
