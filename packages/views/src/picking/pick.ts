/** Finds the element under the cursor: the nearest primitive within the pick tolerance. */
import type { ElementId, Vec2 } from "@grafita/core";
import { segmentDistance } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";

export const pickElement = (
  primitives: readonly DrawingPrimitive[],
  point: Vec2,
  toleranceMm: number,
): ElementId | undefined => {
  let best: { readonly id: ElementId; readonly distance: number } | undefined;
  for (const primitive of primitives) {
    const { a, b } = primitive;
    // Cheap rejection: outside the segment's box grown by the tolerance it cannot be picked.
    if (point.x < Math.min(a.x, b.x) - toleranceMm || point.x > Math.max(a.x, b.x) + toleranceMm) {
      continue;
    }
    if (point.y < Math.min(a.y, b.y) - toleranceMm || point.y > Math.max(a.y, b.y) + toleranceMm) {
      continue;
    }
    const distance = segmentDistance(point, a, b);
    if (distance <= toleranceMm && (best === undefined || distance < best.distance)) {
      best = { id: primitive.source, distance };
    }
  }
  return best?.id;
};
