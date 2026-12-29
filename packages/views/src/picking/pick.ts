/** Finds the element under the cursor: the nearest primitive within the pick tolerance. */
import type { ElementId, Vec2 } from "@grafita/core";
import { insidePolygon, segmentDistance } from "@grafita/geometry";
import type {
  ArcPrimitive,
  DrawingPrimitive,
  FillTone,
  LinePrimitive,
} from "../primitives/primitives.ts";

const TAU = 2 * Math.PI;

const lineDistance = (p: Vec2, line: LinePrimitive, tolerance: number): number => {
  const { a, b } = line;
  // Cheap rejection: outside the segment's box grown by the tolerance it cannot be picked.
  if (p.x < Math.min(a.x, b.x) - tolerance || p.x > Math.max(a.x, b.x) + tolerance) {
    return Infinity;
  }
  if (p.y < Math.min(a.y, b.y) - tolerance || p.y > Math.max(a.y, b.y) + tolerance) {
    return Infinity;
  }
  return segmentDistance(p, a, b);
};

/**
 * Distance to an arc: if the point's direction from the centre falls inside the sweep, it is
 * the gap between its distance to the centre and the radius; otherwise the nearest end point.
 */
export const arcDistance = (p: Vec2, arc: ArcPrimitive): number => {
  const dx = p.x - arc.center.x;
  const dy = p.y - arc.center.y;
  const angle = (((Math.atan2(dy, dx) - arc.startAngle) % TAU) + TAU) % TAU;
  if (angle <= arc.sweep) return Math.abs(Math.hypot(dx, dy) - arc.radius);
  const end = arc.startAngle + arc.sweep;
  const toStart = Math.hypot(
    p.x - (arc.center.x + arc.radius * Math.cos(arc.startAngle)),
    p.y - (arc.center.y + arc.radius * Math.sin(arc.startAngle)),
  );
  const toEnd = Math.hypot(
    p.x - (arc.center.x + arc.radius * Math.cos(end)),
    p.y - (arc.center.y + arc.radius * Math.sin(end)),
  );
  return Math.min(toStart, toEnd);
};

const distanceTo = (p: Vec2, primitive: DrawingPrimitive, tolerance: number): number => {
  if (primitive.kind === "line") return lineDistance(p, primitive, tolerance);
  if (primitive.kind === "arc") return arcDistance(p, primitive);
  // A point inside a fill picks it, but any stroke within the tolerance is nearer.
  if (primitive.kind === "fill") return insidePolygon(primitive.ring, p) ? tolerance : Infinity;
  // Text is picked by its anchor until the text layer measures glyph boxes.
  return Math.hypot(p.x - primitive.position.x, p.y - primitive.position.y) - primitive.height;
};

/**
 * Fills all count as one distance; the one drawn on top wins, so a click on a bed picks the bed
 * and not the room under it (M10.4).
 */
const FILL_RANKS: Partial<Record<FillTone, number>> = { room: 0, surface: 1 };
const rankOf = (p: DrawingPrimitive): number => (p.kind === "fill" ? (FILL_RANKS[p.tone] ?? 2) : 2);

export const pickElement = (
  primitives: readonly DrawingPrimitive[],
  point: Vec2,
  toleranceMm: number,
): ElementId | undefined => {
  let best:
    { readonly id: ElementId; readonly distance: number; readonly rank: number } | undefined;
  for (const primitive of primitives) {
    // The joints of a floor belong to its fill, which already picks the room.
    if (primitive.style === "floor") continue;
    const distance = distanceTo(point, primitive, toleranceMm);
    if (distance > toleranceMm) continue;
    const rank = rankOf(primitive);
    const nearer =
      best === undefined ||
      distance < best.distance ||
      (distance === best.distance && rank > best.rank);
    if (nearer) best = { id: primitive.source, distance, rank };
  }
  return best?.id;
};
