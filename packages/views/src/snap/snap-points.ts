/**
 * Candidate snap points of drawn primitives (doc 08 §2.2): endpoints, midpoints, centers,
 * intersections, the perpendicular foot from the anchor, and the nearest point. Pure, so the
 * snap engine can be tested without a canvas.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { segmentArcIntersections, segmentIntersection, segmentParameter } from "@grafita/geometry";
import type { ArcPrimitive, DrawingPrimitive, LinePrimitive } from "../primitives/primitives.ts";

export type SnapKind =
  "endpoint" | "intersection" | "midpoint" | "center" | "perpendicular" | "nearest";

export interface SnapPoint {
  readonly kind: SnapKind;
  readonly point: Vec2;
}

const TAU = 2 * Math.PI;
const at = (arc: ArcPrimitive, angle: number): Vec2 =>
  vec2(arc.center.x + arc.radius * Math.cos(angle), arc.center.y + arc.radius * Math.sin(angle));
const isCircle = (arc: ArcPrimitive): boolean => arc.sweep >= TAU - 1e-9;

export const fixedPoints = (p: DrawingPrimitive): SnapPoint[] => {
  if (p.kind === "line") {
    const mid = vec2((p.a.x + p.b.x) / 2, (p.a.y + p.b.y) / 2);
    return [
      { kind: "endpoint", point: p.a },
      { kind: "endpoint", point: p.b },
      { kind: "midpoint", point: mid },
    ];
  }
  if (p.kind === "text") return [{ kind: "endpoint", point: p.position }];
  if (p.kind === "fill") return [];
  const center: SnapPoint = { kind: "center", point: p.center };
  if (isCircle(p)) return [center];
  return [
    center,
    { kind: "endpoint", point: at(p, p.startAngle) },
    { kind: "endpoint", point: at(p, p.startAngle + p.sweep) },
    { kind: "midpoint", point: at(p, p.startAngle + p.sweep / 2) },
  ];
};

const lineFoot = (line: LinePrimitive, p: Vec2): Vec2 => {
  const t = segmentParameter(line.a, line.b, p);
  return vec2(line.a.x + t * (line.b.x - line.a.x), line.a.y + t * (line.b.y - line.a.y));
};

const onSweep = (arc: ArcPrimitive, p: Vec2): boolean => {
  const angle = Math.atan2(p.y - arc.center.y, p.x - arc.center.x);
  return isCircle(arc) || (((angle - arc.startAngle) % TAU) + TAU) % TAU <= arc.sweep;
};

const arcFoot = (arc: ArcPrimitive, p: Vec2): Vec2 | undefined => {
  const d = Math.hypot(p.x - arc.center.x, p.y - arc.center.y);
  if (d === 0) return undefined;
  const q = vec2(
    arc.center.x + ((p.x - arc.center.x) * arc.radius) / d,
    arc.center.y + ((p.y - arc.center.y) * arc.radius) / d,
  );
  return onSweep(arc, q) ? q : undefined;
};

/** Closest point of the primitive to p (undefined for text and off-sweep arcs). */
export const nearestOn = (prim: DrawingPrimitive, p: Vec2): Vec2 | undefined => {
  if (prim.kind === "line") return lineFoot(prim, p);
  return prim.kind === "arc" ? arcFoot(prim, p) : undefined;
};

/** Foot of the perpendicular from `anchor` onto the line through the primitive. */
export const perpendicularFoot = (prim: DrawingPrimitive, anchor: Vec2): Vec2 | undefined => {
  if (prim.kind !== "line") return prim.kind === "arc" ? arcFoot(prim, anchor) : undefined;
  const dx = prim.b.x - prim.a.x;
  const dy = prim.b.y - prim.a.y;
  const length2 = dx * dx + dy * dy;
  if (length2 === 0) return undefined;
  const t = ((anchor.x - prim.a.x) * dx + (anchor.y - prim.a.y) * dy) / length2;
  return t < 0 || t > 1 ? undefined : vec2(prim.a.x + t * dx, prim.a.y + t * dy);
};

export const crossings = (p: DrawingPrimitive, q: DrawingPrimitive): Vec2[] => {
  if (p.kind === "line" && q.kind === "line") {
    const hit = segmentIntersection(p.a, p.b, q.a, q.b);
    return hit === undefined ? [] : [hit];
  }
  if (p.kind === "line" && q.kind === "arc") return [...segmentArcIntersections(p.a, p.b, q)];
  if (p.kind === "arc" && q.kind === "line") return [...segmentArcIntersections(q.a, q.b, p)];
  return [];
};
