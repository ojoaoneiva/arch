/**
 * Finds the closed outline around a click for the hatch tool: among the elements drawn as
 * closed curves (closed polylines, rectangles, polygons, circles), the smallest that contains
 * the point. A circle becomes a 96-sided polygon, the same chords the renderer draws.
 */
import type { Vec2 } from "@grafita/core";
import { insidePolygon, isClosed, pointAt, signedArea, type Curve } from "@grafita/geometry";
import type { ToolContext } from "./tool.ts";

const CIRCLE_SIDES = 96;

const polygonOf = (curve: Curve): readonly Vec2[] =>
  curve.kind === "path"
    ? curve.points
    : Array.from({ length: CIRCLE_SIDES }, (_, i) => pointAt(curve, i / CIRCLE_SIDES));

export const findHatchBoundary = (
  context: ToolContext,
  point: Vec2,
): readonly Vec2[] | undefined => {
  let best: readonly Vec2[] | undefined;
  let bestArea = Number.POSITIVE_INFINITY;
  for (const element of context.model.elements.values()) {
    if (element.levelId !== context.levelId) continue;
    const curve = context.plans.toCurve(element);
    if (curve === undefined || !isClosed(curve)) continue;
    const polygon = polygonOf(curve);
    const area = Math.abs(signedArea(polygon));
    if (area < bestArea && insidePolygon(polygon, point)) {
      best = polygon;
      bestArea = area;
    }
  }
  return best;
};
