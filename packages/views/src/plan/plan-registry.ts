/**
 * How each element kind draws itself in plan (CLAUDE.md rule 4: registered, no switch).
 * Kinds without a plan representation simply do not appear in the plan.
 */
import type { Element } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";

export interface PlanRepresentation {
  readonly kind: string;
  readonly draw: (element: Element) => readonly DrawingPrimitive[];
}

export interface PlanRegistry {
  readonly draw: (element: Element) => readonly DrawingPrimitive[];
}

export const createPlanRegistry = (
  representations: readonly PlanRepresentation[],
): PlanRegistry => {
  const byKind = new Map(representations.map((r) => [r.kind, r]));
  return { draw: (element) => byKind.get(element.kind)?.draw(element) ?? [] };
};
