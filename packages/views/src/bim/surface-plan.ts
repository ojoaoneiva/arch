/**
 * Slabs, floors and ceilings in plan (M2.4). A floor finish is a light fill with a thin outline;
 * a slab is its outline; a ceiling, above the cutting plane, is a thin outline only.
 */
import { CEILING, FLOOR, SLAB, type Element, type SurfaceProps, type Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { parapetStrips } from "./parapet.ts";

const outline = (element: Element, style: LineStyle): DrawingPrimitive[] => {
  const ring = (element.props as unknown as SurfaceProps).boundary;
  return ring.map((a, i) => ({
    kind: "line",
    source: element.id,
    a,
    b: ring[(i + 1) % ring.length] as Vec2,
    style,
  }));
};

const fill = (element: Element): DrawingPrimitive => ({
  kind: "fill",
  source: element.id,
  ring: (element.props as unknown as SurfaceProps).boundary,
  tone: "surface",
  style: "detail",
});

/** The parapet's inner face, one line per edge: the strip's side away from the edge. */
const parapetLines = (element: Element): DrawingPrimitive[] =>
  parapetStrips(element.props as unknown as SurfaceProps).map((strip) => ({
    kind: "line",
    source: element.id,
    a: strip[3] as Vec2,
    b: strip[2] as Vec2,
    style: "detail",
  }));

export const slabPlan: PlanRepresentation = {
  kind: SLAB,
  draw: (e) => [...outline(e, "detail"), ...parapetLines(e)],
};
export const floorPlan: PlanRepresentation = {
  kind: FLOOR,
  draw: (e) => [fill(e), ...outline(e, "hatch")],
};
export const ceilingPlan: PlanRepresentation = { kind: CEILING, draw: (e) => outline(e, "hatch") };
