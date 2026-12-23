/**
 * Alignment guides and the magnet (M5B.14, design section 7 "Desenhar parede"). While drawing,
 * a cursor whose x or y comes close to that of a point already drawn (a wall corner, the start
 * of the first wall of an L) is pulled onto the same x or y, and a guide runs from that point
 * to the cursor. Within the reach the point holds; moving a little further lets it go.
 *
 * Wall nodes (the ends of a wall's axis) pull from further away than other points: joining
 * walls at their nodes is the common case.
 */
import { vec2, type Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LinePrimitive } from "../primitives/primitives.ts";

/** One coordinate pulled onto a drawn point: the value and the point it comes from. */
export interface Alignment {
  readonly value: number;
  readonly from: Vec2;
}

export interface Alignments {
  readonly x: Alignment | undefined;
  readonly y: Alignment | undefined;
}

/** Wall nodes pull from this many tolerances away (a magnet for joining walls). */
export const NODE_REACH = 2;

/** Points worth aligning to: ends of the drawn lines (no hatch, dimensions or guides). */
const ALIGNABLE: ReadonlySet<string> = new Set(["detail", "axis", "frame", "beyond", "demolished"]);

const endsOf = (primitives: readonly DrawingPrimitive[]): Vec2[] =>
  primitives.flatMap((p) => (p.kind === "line" && ALIGNABLE.has(p.style) ? [p.a, p.b] : []));

/** The ends of wall axes (invisible "axis" lines), the nodes walls join at. */
export const wallNodes = (primitives: readonly DrawingPrimitive[]): Vec2[] =>
  primitives.flatMap((p) => (p.kind === "line" && p.style === "axis" ? [p.a, p.b] : []));

/** The node within NODE_REACH tolerances of the cursor, the closest one. */
export const nodeMagnet = (
  primitives: readonly DrawingPrimitive[],
  cursor: Vec2,
  tolerance: number,
): Vec2 | undefined => {
  let best: Vec2 | undefined;
  let bestDistance = tolerance * NODE_REACH;
  for (const node of wallNodes(primitives)) {
    const d = Math.hypot(node.x - cursor.x, node.y - cursor.y);
    if (d <= bestDistance) {
      best = node;
      bestDistance = d;
    }
  }
  return best;
};

const closest = (
  points: readonly Vec2[],
  cursor: Vec2,
  axis: "x" | "y",
  tolerance: number,
): Alignment | undefined => {
  const other = axis === "x" ? "y" : "x";
  let best: Alignment | undefined;
  let bestAcross = Infinity;
  for (const p of points) {
    if (Math.abs(p[axis] - cursor[axis]) > tolerance) continue;
    // Not the cursor's own spot: an alignment is with a point somewhere else.
    const across = Math.abs(p[other] - cursor[other]);
    if (across <= tolerance || across >= bestAcross) continue;
    best = { value: p[axis], from: p };
    bestAcross = across;
  }
  return best;
};

/** The drawn points the cursor's x and y line up with, within the tolerance. */
export const alignments = (
  primitives: readonly DrawingPrimitive[],
  cursor: Vec2,
  tolerance: number,
): Alignments => {
  const points = endsOf(primitives);
  return { x: closest(points, cursor, "x", tolerance), y: closest(points, cursor, "y", tolerance) };
};

/** The point with the aligned coordinates applied, unless `keep` holds that coordinate. */
export const aligned = (point: Vec2, found: Alignments, keep?: "x" | "y"): Vec2 =>
  vec2(
    keep !== "x" && found.x !== undefined ? found.x.value : point.x,
    keep !== "y" && found.y !== undefined ? found.y.value : point.y,
  );

/** Guide lines from each aligned point to where the cursor ends up. */
export const alignmentGuides = (
  point: Vec2,
  found: Alignments,
  guide: (a: Vec2, b: Vec2) => LinePrimitive,
): LinePrimitive[] => [
  ...(found.x !== undefined && found.x.value === point.x ? [guide(found.x.from, point)] : []),
  ...(found.y !== undefined && found.y.value === point.y ? [guide(found.y.from, point)] : []),
];
