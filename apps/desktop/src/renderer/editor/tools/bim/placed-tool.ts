/**
 * One tool for the elements placed by points (M5.2, M5.11): columns and footings with one
 * click, the stair with its start and the direction it climbs, the ramp with its start and end.
 * Properties set before placing come from the session defaults; the tool then hands back to
 * Selecionar (ADR-053).
 */
import { addElement, newElementId, type Element, type ElementId, type Vec2 } from "@grafita/core";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext, type ToolStep } from "../tool.ts";
import { PLACED, type PlacedSpec } from "./placed-specs.ts";

/** The props of the next element: the standard ones, then what Properties set. */
export const placedProps = (
  toolId: string,
  context: Pick<ToolContext, "defaults">,
): Readonly<Record<string, unknown>> => {
  const spec = PLACED[toolId];
  return spec === undefined ? {} : { ...spec.props, ...context.defaults.placed[toolId] };
};

const where = (spec: PlacedSpec, a: Vec2, b: Vec2 | undefined) => {
  if (spec.gesture === "point") return { position: a };
  if (spec.gesture === "line") return { start: a, end: b ?? a };
  const rotation = b === undefined ? 0 : Math.atan2(b.y - a.y, b.x - a.x);
  return { start: a, rotation };
};

export const placedElement = (
  toolId: string,
  context: ToolContext,
  points: { readonly a: Vec2; readonly b?: Vec2 | undefined },
  id: ElementId,
): Element | undefined => {
  const spec = PLACED[toolId];
  if (spec === undefined) return undefined;
  return {
    id,
    kind: spec.kind,
    levelId: context.levelId,
    props: { ...placedProps(toolId, context), ...where(spec, points.a, points.b) },
  };
};

export const createPlacedTool = (toolId: string): Tool => {
  let first: Vec2 | undefined;
  const spec = PLACED[toolId];
  const waiting = (): ToolStep => ({
    ...hintOnly(spec?.hints[first === undefined ? 0 : 1] ?? "hint.unavailable"),
    anchor: first,
  });
  const placing = (context: ToolContext, a: Vec2, b: Vec2 | undefined): ToolStep => {
    const element = placedElement(toolId, context, { a, b }, newElementId());
    first = undefined;
    return element === undefined ? waiting() : { ...waiting(), command: addElement(element) };
  };
  return {
    start: () => {
      first = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (spec?.gesture === "point") return placing(context, point, undefined);
      if (first === undefined) {
        first = point;
        return waiting();
      }
      return placing(context, first, point);
    },
    pointerMove: (context, cursor) => {
      if (spec?.gesture === "line" && first === undefined) return waiting();
      const points = first === undefined ? { a: cursor } : { a: first, b: cursor };
      const ghost = placedElement(toolId, context, points, PREVIEW_SOURCE);
      const preview =
        ghost === undefined
          ? []
          : context.plans
              .draw(ghost, { model: context.model, drawPart: () => [] })
              .filter((p) => p.kind !== "fill");
      return { ...waiting(), preview };
    },
    finish: () => {
      first = undefined;
      return waiting();
    },
  };
};
