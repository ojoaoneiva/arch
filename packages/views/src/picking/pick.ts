/** Finds the element under the cursor: the nearest primitive within the pick tolerance. */
import type { ElementId, Vec2 } from "@grafita/core";
import { distanceToSegment } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";

export const pickElement = (
  primitives: readonly DrawingPrimitive[],
  point: Vec2,
  toleranceMm: number,
): ElementId | undefined => {
  let best: { readonly id: ElementId; readonly distance: number } | undefined;
  for (const primitive of primitives) {
    const distance = distanceToSegment(point, primitive.a, primitive.b);
    if (distance <= toleranceMm && (best === undefined || distance < best.distance)) {
      best = { id: primitive.source, distance };
    }
  }
  return best?.id;
};
