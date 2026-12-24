/**
 * The snap and inference engine (M1.2). Given the cursor, the drawn primitives, the tolerance
 * and the tool's anchor, it returns the point to use and what to show:
 * 1. object snaps near the cursor, by priority: endpoint, intersection, midpoint, center,
 *    perpendicular (from the anchor), nearest;
 * 2. otherwise, from the anchor: Orto locks to the horizontal or vertical, and without Orto a
 *    cursor close to either axis is pulled onto it, with a guide line (#9F2A2E, the preview);
 * 3. alignments with points already drawn, and the stronger pull of wall nodes (M5B.14,
 *    snap-align.ts).
 */
import { vec2, type ElementId, type Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LinePrimitive } from "../primitives/primitives.ts";
import {
  crossings,
  fixedPoints,
  nearestOn,
  perpendicularFoot,
  type SnapKind,
  type SnapPoint,
} from "./snap-points.ts";
import { aligned, alignmentGuides, alignments, nodeMagnet } from "./snap-align.ts";

export interface SnapOptions {
  readonly objects: boolean;
  readonly ortho: boolean;
}

export interface SnapResult {
  readonly point: Vec2;
  readonly kind?: SnapKind;
  /** Interface lines: the axis guide and the snap marker. */
  readonly guides: readonly LinePrimitive[];
}

const PRIORITY: readonly SnapKind[] = [
  "endpoint",
  "intersection",
  "midpoint",
  "center",
  "perpendicular",
  "nearest",
];

const GUIDE_SOURCE = "snap" as ElementId;
const guide = (a: Vec2, b: Vec2): LinePrimitive => ({
  kind: "line",
  source: GUIDE_SOURCE,
  a,
  b,
  style: "guide",
});

const near = (p: Vec2, q: Vec2, tolerance: number): boolean =>
  Math.abs(p.x - q.x) <= tolerance && Math.abs(p.y - q.y) <= tolerance;

/** Primitives within reach of the cursor (box test first: cheap for big drawings). */
const nearby = (primitives: readonly DrawingPrimitive[], cursor: Vec2, tolerance: number) =>
  primitives.filter((p) => {
    const q = nearestOn(p, cursor);
    if (q !== undefined && Math.hypot(q.x - cursor.x, q.y - cursor.y) <= tolerance) return true;
    return p.kind === "arc" && near(p.center, cursor, tolerance);
  });

const candidates = (
  close: readonly DrawingPrimitive[],
  cursor: Vec2,
  anchor: Vec2 | undefined,
): SnapPoint[] => {
  const points: SnapPoint[] = close.flatMap(fixedPoints);
  close.forEach((p, i) => {
    for (const q of close.slice(i + 1)) {
      points.push(...crossings(p, q).map((point) => ({ kind: "intersection" as const, point })));
    }
    const foot = anchor === undefined ? undefined : perpendicularFoot(p, anchor);
    if (foot !== undefined) points.push({ kind: "perpendicular", point: foot });
    const nearest = nearestOn(p, cursor);
    if (nearest !== undefined) points.push({ kind: "nearest", point: nearest });
  });
  return points;
};

const bestSnap = (points: readonly SnapPoint[], cursor: Vec2, tolerance: number) => {
  const reachable = points.filter((s) => near(s.point, cursor, tolerance));
  const rank = (s: SnapPoint): number => PRIORITY.indexOf(s.kind);
  const distance = (s: SnapPoint): number => Math.hypot(s.point.x - cursor.x, s.point.y - cursor.y);
  return [...reachable].sort((a, b) => rank(a) - rank(b) || distance(a) - distance(b))[0];
};

/** Square marker around the snapped point, sized to the pick tolerance. */
const marker = (p: Vec2, size: number): LinePrimitive[] => {
  const corners = [
    vec2(p.x - size, p.y - size),
    vec2(p.x + size, p.y - size),
    vec2(p.x + size, p.y + size),
    vec2(p.x - size, p.y + size),
  ];
  return corners.map((c, i) => guide(c, corners[(i + 1) % 4] as Vec2));
};

/** Within this angle of the horizontal or vertical the line locks onto it (design: 4°). */
const LOCK_ANGLE = Math.tan((3 * Math.PI) / 180);

interface Locked extends SnapResult {
  /** The coordinate the lock fixes (y for a horizontal line). */
  readonly holds: "x" | "y";
}

const axisLock = (
  anchor: Vec2,
  cursor: Vec2,
  tolerance: number,
  ortho: boolean,
): Locked | undefined => {
  const dx = Math.abs(cursor.x - anchor.x);
  const dy = Math.abs(cursor.y - anchor.y);
  const horizontal = dy <= dx;
  const off = Math.min(dx, dy);
  if (!ortho && off > tolerance && off > Math.max(dx, dy) * LOCK_ANGLE) return undefined;
  const point = horizontal ? vec2(cursor.x, anchor.y) : vec2(anchor.x, cursor.y);
  return { point, guides: [guide(anchor, point)], holds: horizontal ? "y" : "x" };
};

/**
 * The axis lock and the alignments together (M5B.14): drawing the last wall of a U, the lock
 * keeps it horizontal and the alignment stops it where the first wall started.
 */
const inferred = (
  primitives: readonly DrawingPrimitive[],
  cursor: Vec2,
  tolerance: number,
  locked: Locked | undefined,
): SnapResult | undefined => {
  const base = locked?.point ?? cursor;
  const found = alignments(primitives, base, tolerance);
  if (found.x === undefined && found.y === undefined) return locked;
  const point = aligned(base, found, locked?.holds);
  const lock = locked?.guides.map((g) => guide(g.a, point)) ?? [];
  return { point, guides: [...lock, ...alignmentGuides(point, found, guide)] };
};

/** With object snaps on: nodes, drawn points, then the axis lock and alignments. */
const objectSnap = (
  primitives: readonly DrawingPrimitive[],
  cursor: Vec2,
  tolerance: number,
  { anchor, options }: { readonly anchor: Vec2 | undefined; readonly options: SnapOptions },
): SnapResult => {
  const node = nodeMagnet(primitives, cursor, tolerance);
  if (node !== undefined)
    return { point: node, kind: "endpoint", guides: marker(node, tolerance / 2) };
  const close = nearby(primitives, cursor, tolerance);
  const best = bestSnap(candidates(close, cursor, anchor), cursor, tolerance);
  if (best !== undefined && best.kind !== "nearest") {
    return { point: best.point, kind: best.kind, guides: marker(best.point, tolerance / 2) };
  }
  const locked =
    anchor === undefined ? undefined : axisLock(anchor, cursor, tolerance, options.ortho);
  const tracked = inferred(primitives, cursor, tolerance, locked);
  if (tracked !== undefined) return tracked;
  if (best !== undefined)
    return { point: best.point, kind: best.kind, guides: marker(best.point, tolerance / 3) };
  return { point: cursor, guides: [] };
};

export const snapPoint = (
  primitives: readonly DrawingPrimitive[],
  cursor: Vec2,
  tolerance: number,
  context: { readonly anchor: Vec2 | undefined; readonly options: SnapOptions },
): SnapResult => {
  const { anchor, options } = context;
  if (options.objects) return objectSnap(primitives, cursor, tolerance, context);
  const locked =
    anchor === undefined || !options.ortho ? undefined : axisLock(anchor, cursor, tolerance, true);
  return locked ?? { point: cursor, guides: [] };
};
