/**
 * Walls meeting at a node (M2.2, doc 05).
 *
 * Geometry note: the ends at a node are sorted by angle. Between two neighbours, the
 * counter-clockwise face of one crosses the clockwise face of the next at a corner point. Each
 * cap runs from its clockwise corner, through the node, to its counter-clockwise corner, so the
 * walls tile the junction with no hole and no overlap: an L becomes a mitre, three or more walls
 * meet at the node. A corner too far away (walls folding back on each other) falls back to a
 * square end, like the mitre limit of drawing programs.
 */
import { add2, scale2, sub2, type Vec2 } from "@grafita/core";
import { lineLineHit } from "../intersect/intersect.ts";
import { leftNormal, squareCap, type WallCap, type WallEnd } from "./wall-ends.ts";

/** Endpoints closer than this meet at one node. */
export const NODE_TOLERANCE_MM = 1;
const MITER_FACTOR = 6;

export const nodeKey = (p: Vec2): string =>
  `${String(Math.round(p.x / NODE_TOLERANCE_MM))}:${String(Math.round(p.y / NODE_TOLERANCE_MM))}`;

/** Where the counter-clockwise face of `a` meets the clockwise face of `b`, within the limit. */
const corner = (a: WallEnd, b: WallEnd): Vec2 | undefined => {
  const pa = add2(a.point, scale2(leftNormal(a.d), a.ccwOffset));
  const pb = sub2(b.point, scale2(leftNormal(b.d), b.cwOffset));
  const hit = lineLineHit(pa, add2(pa, a.d), pb, add2(pb, b.d));
  if (hit === undefined) return undefined;
  const reach = Math.max(a.ccwOffset, a.cwOffset, b.ccwOffset, b.cwOffset, 1) * MITER_FACTOR;
  const far = Math.hypot(hit.point.x - a.point.x, hit.point.y - a.point.y) > reach;
  return far ? undefined : hit.point;
};

/** Caps of the ends meeting at one node (two or more). */
export const joinNode = (ends: readonly WallEnd[]): Map<WallEnd, WallCap> => {
  const sorted = [...ends].sort((a, b) => Math.atan2(a.d.y, a.d.x) - Math.atan2(b.d.y, b.d.x));
  const cw = new Map<WallEnd, Vec2>();
  const ccw = new Map<WallEnd, Vec2>();
  sorted.forEach((a, i) => {
    const b = sorted[(i + 1) % sorted.length] as WallEnd;
    const point = corner(a, b);
    if (point === undefined) return;
    ccw.set(a, point);
    cw.set(b, point);
  });
  return new Map(
    sorted.map((end) => {
      const square = squareCap(end);
      const cap: WallCap = {
        cw: cw.get(end) ?? square.cw,
        ccw: ccw.get(end) ?? square.ccw,
        mid: end.point,
        joined: true,
      };
      return [end, cap] as const;
    }),
  );
};
