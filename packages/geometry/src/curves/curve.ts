/**
 * A plan curve for trim and extend: a path (a line is a 2-point path) or an arc (a circle is a
 * closed arc of sweep 2π). Positions along a curve use one parameter `s`:
 * - on a path of n segments, s runs 0..n and segment i covers [i, i + 1];
 * - on an arc, s runs 0..1 through the sweep, counter-clockwise.
 * Trim cuts a curve at its crossings with the others and drops the piece under the click.
 */
import { vec2, type Vec2 } from "@grafita/core";

export interface PathCurve {
  readonly kind: "path";
  readonly points: readonly Vec2[];
  readonly closed: boolean;
}

export interface ArcCurve {
  readonly kind: "arc";
  readonly center: Vec2;
  readonly radius: number;
  readonly startAngle: number;
  readonly sweep: number;
}

export type Curve = PathCurve | ArcCurve;

const TAU = 2 * Math.PI;

export const isClosed = (curve: Curve): boolean =>
  curve.kind === "path" ? curve.closed : curve.sweep >= TAU - 1e-9;

export const segmentsOfPath = (path: PathCurve): (readonly [Vec2, Vec2])[] => {
  const { points } = path;
  const count = path.closed ? points.length : points.length - 1;
  return Array.from(
    { length: Math.max(count, 0) },
    (_, i) => [points[i] as Vec2, points[(i + 1) % points.length] as Vec2] as const,
  );
};

/** Length of the parameter range: segment count of a path, 1 for an arc. */
export const parameterSpan = (curve: Curve): number =>
  curve.kind === "path" ? segmentsOfPath(curve).length : 1;

const lerp = (a: Vec2, b: Vec2, t: number): Vec2 =>
  vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

export const pointAt = (curve: Curve, s: number): Vec2 => {
  if (curve.kind === "arc") {
    const angle = curve.startAngle + s * curve.sweep;
    return vec2(
      curve.center.x + curve.radius * Math.cos(angle),
      curve.center.y + curve.radius * Math.sin(angle),
    );
  }
  const segments = segmentsOfPath(curve);
  const index = Math.min(Math.floor(s), segments.length - 1);
  const [a, b] = segments[index] as readonly [Vec2, Vec2];
  return lerp(a, b, s - index);
};

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** Parameter of the point on the segment closest to p, 0..1. */
export const segmentParameter = (a: Vec2, b: Vec2, p: Vec2): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  return length2 === 0 ? 0 : clamp01(((p.x - a.x) * dx + (p.y - a.y) * dy) / length2);
};

/** Arc parameter of the direction of p (0..1 inside the sweep; may fall outside it). */
export const arcParameter = (arc: ArcCurve, p: Vec2): number => {
  const angle = Math.atan2(p.y - arc.center.y, p.x - arc.center.x);
  const relative = (((angle - arc.startAngle) % TAU) + TAU) % TAU;
  return relative / arc.sweep;
};

/** Parameter of the curve point nearest to p. */
export const nearestParameter = (curve: Curve, p: Vec2): number => {
  if (curve.kind === "arc") {
    const s = arcParameter(curve, p);
    if (s <= 1) return s;
    // Outside the sweep: whichever end is closer in angle.
    return (s - 1) * curve.sweep < TAU - s * curve.sweep ? 1 : 0;
  }
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [i, [a, b]] of segmentsOfPath(curve).entries()) {
    const t = segmentParameter(a, b, p);
    const q = lerp(a, b, t);
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = i + t;
    }
  }
  return best;
};
