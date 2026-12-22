/**
 * How each element kind draws itself in plan (CLAUDE.md rule 4: registered, no switch).
 * Kinds without a plan representation simply do not appear in the plan.
 *
 * A kind may also describe itself as a curve (geometry's Curve) and rebuild itself from one:
 * that is what trim, extend and offset work on, so they need no per-kind code.
 */
import type { BlockPart, Element, ElementId, Model } from "@grafita/core";
import type { Curve } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";

/** A new element body (kind and props) built from a curve. */
export interface CurveElement {
  readonly kind: string;
  readonly props: object;
}

/**
 * What a representation may use besides its element: the model (block definitions) and a way
 * to draw a nested part with the same registry (a block's contents), tagged with `source`.
 */
export interface PlanScope {
  readonly model: Model;
  readonly drawPart: (part: BlockPart, source: ElementId) => readonly DrawingPrimitive[];
}

export interface PlanRepresentation {
  readonly kind: string;
  readonly draw: (element: Element, scope: PlanScope) => readonly DrawingPrimitive[];
  readonly toCurve?: (element: Element) => Curve;
  /** The element rebuilt along `curve` (a trimmed piece, an offset copy). */
  readonly fromCurve?: (curve: Curve, element: Element) => CurveElement | undefined;
}

export interface PlanRegistry {
  readonly draw: (element: Element, scope: PlanScope) => readonly DrawingPrimitive[];
  readonly toCurve: (element: Element) => Curve | undefined;
  readonly fromCurve: (curve: Curve, element: Element) => CurveElement | undefined;
}

export const createPlanRegistry = (
  representations: readonly PlanRepresentation[],
): PlanRegistry => {
  const byKind = new Map(representations.map((r) => [r.kind, r]));
  return {
    draw: (element, scope) => byKind.get(element.kind)?.draw(element, scope) ?? [],
    toCurve: (element) => byKind.get(element.kind)?.toCurve?.(element),
    fromCurve: (curve, element) => byKind.get(element.kind)?.fromCurve?.(curve, element),
  };
};
