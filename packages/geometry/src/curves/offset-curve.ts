/**
 * Offset of a curve toward a side point: a path moves every segment along its normal (mitred
 * corners, see offsetPolyline); an arc keeps its center and changes its radius. The side is
 * where `toward` lies: left or right of the nearest segment, outside or inside the arc.
 */
import type { Vec2 } from "@grafita/core";
import { offsetPolyline } from "../offset/offset.ts";
import { nearestParameter, pointAt, segmentsOfPath, type Curve } from "./curve.ts";

/** Distance from p to the curve. */
export const distanceToCurve = (curve: Curve, p: Vec2): number => {
  const q = pointAt(curve, nearestParameter(curve, p));
  return Math.hypot(q.x - p.x, q.y - p.y);
};

const leftOfPath = (curve: Extract<Curve, { kind: "path" }>, p: Vec2): boolean => {
  const s = nearestParameter(curve, p);
  const segments = segmentsOfPath(curve);
  const [a, b] = segments[Math.min(Math.floor(s), segments.length - 1)] as readonly [Vec2, Vec2];
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0;
};

/** The curve offset by `distance` (> 0) toward `toward`, or undefined if it collapses. */
export const offsetCurve = (curve: Curve, distance: number, toward: Vec2): Curve | undefined => {
  if (!(distance > 0)) return undefined;
  if (curve.kind === "arc") {
    const outside = Math.hypot(toward.x - curve.center.x, toward.y - curve.center.y) > curve.radius;
    const radius = curve.radius + (outside ? distance : -distance);
    return radius > 0 ? { ...curve, radius } : undefined;
  }
  const signed = leftOfPath(curve, toward) ? distance : -distance;
  return { ...curve, points: offsetPolyline(curve.points, curve.closed, signed) };
};
