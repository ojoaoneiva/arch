/** Plants and people in plan (M10.26, M10.27): the figure seen from above, at its place. */
import {
  applyAffine,
  ENTOURAGE,
  LIBRARY_OBJECT,
  vec2,
  type Element,
  type EntourageProps,
  type LibraryObjectProps,
  type Vec2,
} from "@grafita/core";
import { furnitureMatrix } from "../furniture/furniture-plan.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { plantDrawing } from "./figure.ts";
import { figurePrimitives } from "./figure-primitives.ts";
import { personDrawing } from "./people-figures.ts";

type PlantDrawing = "symbol" | "lines" | "patches";

const placeOf = (p: LibraryObjectProps | EntourageProps) => {
  const m = furnitureMatrix(p);
  return (q: Vec2): Vec2 => applyAffine(m, vec2(q.x * p.scale, q.y * p.scale));
};

const known = {
  lines: new WeakMap<Element, readonly DrawingPrimitive[] | undefined>(),
  patches: new WeakMap<Element, readonly DrawingPrimitive[] | undefined>(),
};

const drawPlant = (element: Element, lined: boolean): readonly DrawingPrimitive[] | undefined => {
  const p = element.props as unknown as LibraryObjectProps;
  const figure = plantDrawing(p.model, p.variant, "top");
  return figure === undefined
    ? undefined
    : figurePrimitives(figure, { source: element.id, at: placeOf(p), lined });
};

/** A plant as the illustrated styles draw it; undefined where its symbol stays. */
export const plantPlan = (
  element: Element,
  how: PlantDrawing,
): readonly DrawingPrimitive[] | undefined => {
  if (how === "symbol" || element.kind !== LIBRARY_OBJECT) return undefined;
  const made = known[how];
  if (!made.has(element)) made.set(element, drawPlant(element, how === "lines"));
  return made.get(element);
};

export const entouragePlan: PlanRepresentation = {
  kind: ENTOURAGE,
  draw: (element) => {
    const p = element.props as unknown as EntourageProps;
    return figurePrimitives(personDrawing(p.figure, "top"), {
      source: element.id,
      at: placeOf(p),
      lined: true,
    });
  },
};
