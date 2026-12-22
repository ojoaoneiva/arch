/**
 * Automatic dimension (doc 08): click a line or polyline and every segment is dimensioned in
 * one chain, on the side of the click, CHAIN_GAP mm away from the element. A closed outline is
 * dimensioned along its first side. One element, so one undo step.
 */
import { addPlanElement, DEFAULT_TEXT_HEIGHT, DIMENSION, type Vec2 } from "@grafita/core";
import { pickElement } from "@grafita/views";
import { offsetOf } from "./annotation-tools.ts";
import { hintOnly, type Tool } from "./tool.ts";

export const CHAIN_GAP = 500;
const HINT = "hint.dimensionAuto";

export const createAutoDimensionTool = (): Tool => ({
  start: () => hintOnly(HINT),
  pointerDown: (context, point) => {
    const id = pickElement(context.primitives, point, context.toleranceMm);
    const element = id === undefined ? undefined : context.model.elements.get(id);
    const curve = element === undefined ? undefined : context.plans.toCurve(element);
    if (curve?.kind !== "path") return hintOnly("hint.editNothing");
    const points = curve.closed ? curve.points.slice(0, 2) : curve.points;
    const side = offsetOf(points[0] as Vec2, points.at(-1) as Vec2, point) >= 0 ? 1 : -1;
    return {
      ...hintOnly(HINT),
      command: addPlanElement(context.levelId, DIMENSION, {
        points,
        offset: side * CHAIN_GAP,
        textHeight: DEFAULT_TEXT_HEIGHT,
      }),
    };
  },
  pointerMove: () => hintOnly(HINT),
});
