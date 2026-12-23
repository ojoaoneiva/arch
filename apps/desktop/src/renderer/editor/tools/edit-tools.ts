/**
 * Curve edits (M1.3): trim (TR), extend (EX) and offset (OF). They work on any element whose
 * plan representation describes it as a curve (lines, polylines, circles, arcs), through the
 * plan registry, so a new kind gets them by registering its curve, not by editing these tools.
 *
 * - trim: the clicked piece between the nearest crossings with other elements disappears;
 * - extend: the end nearest the click grows to the next element in its direction;
 * - offset: pick an element, then click the side; the distance is the click's distance or
 *   a typed value. The copy keeps going: pick the next element.
 */
import {
  addPlanElement,
  removeElement,
  transaction,
  type Command,
  type Element,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { distanceToCurve, extendPath, offsetCurve, trimCurve, type Curve } from "@grafita/geometry";
import { pickElement, type CurveElement } from "@grafita/views";
import { hintOnly, type Tool, type ToolContext, type ToolStep } from "./tool.ts";

export const EDIT_HINTS = {
  trim: "hint.trim",
  extend: "hint.extend",
  nothing: "hint.editNothing",
  offsetPick: "hint.offsetPick",
  offsetSide: "hint.offsetSide",
} as const;

interface Picked {
  readonly element: Element;
  readonly curve: Curve;
}

const pickCurve = (context: ToolContext, point: Vec2): Picked | undefined => {
  const id = pickElement(context.primitives, point, context.toleranceMm);
  const element = id === undefined ? undefined : context.model.elements.get(id);
  const curve = element === undefined ? undefined : context.plans.toCurve(element);
  return element === undefined || curve === undefined ? undefined : { element, curve };
};

/** Curves of every other element on the level (the cutting edges and boundaries). */
const otherCurves = (context: ToolContext, except: ElementId): Curve[] =>
  [...context.model.elements.values()]
    .filter((e) => e.id !== except && e.levelId === context.levelId)
    .flatMap((e) => context.plans.toCurve(e) ?? []);

const add = (context: ToolContext, body: CurveElement, id?: ElementId): Command =>
  addPlanElement(context.levelId, body.kind, body.props, id);

/** Replaces the element by the curves; the first piece keeps its id (and so its selection). */
const replaceWith = (
  context: ToolContext,
  picked: Picked,
  curves: readonly Curve[],
  label: string,
): Command | undefined => {
  const bodies = curves.flatMap((c) => context.plans.fromCurve(c, picked.element) ?? []);
  if (bodies.length !== curves.length) return undefined;
  const added = bodies.map((body, i) =>
    add(context, body, i === 0 ? picked.element.id : undefined),
  );
  return transaction(label, [removeElement(picked.element.id), ...added]);
};

const editTool = (
  hintKey: string,
  edit: (context: ToolContext, picked: Picked, point: Vec2) => Command | undefined,
): Tool => ({
  start: () => hintOnly(hintKey),
  pointerDown: (context, point) => {
    const picked = pickCurve(context, point);
    const command = picked === undefined ? undefined : edit(context, picked, point);
    return command === undefined
      ? hintOnly(EDIT_HINTS.nothing)
      : { ...hintOnly(hintKey), command, selection: new Set() };
  },
  pointerMove: () => hintOnly(hintKey),
  repeats: true,
});

export const createTrimTool = (): Tool =>
  editTool(EDIT_HINTS.trim, (context, picked, point) => {
    const pieces = trimCurve(picked.curve, otherCurves(context, picked.element.id), point);
    return pieces === undefined ? undefined : replaceWith(context, picked, pieces, "trim");
  });

export const createExtendTool = (): Tool =>
  editTool(EDIT_HINTS.extend, (context, picked, point) => {
    if (picked.curve.kind !== "path") return undefined;
    const longer = extendPath(picked.curve, otherCurves(context, picked.element.id), point);
    return longer === undefined ? undefined : replaceWith(context, picked, [longer], "extend");
  });

export const createOffsetTool = (): Tool => {
  let picked: Picked | undefined;
  let typedDistance: number | undefined;
  const hint = (): ToolStep =>
    hintOnly(picked === undefined ? EDIT_HINTS.offsetPick : EDIT_HINTS.offsetSide);
  return {
    start: hint,
    pointerDown: (context, point) => {
      if (picked === undefined) {
        picked = pickCurve(context, point);
        return picked === undefined
          ? hintOnly(EDIT_HINTS.nothing)
          : { ...hint(), selection: new Set([picked.element.id]) };
      }
      const distance = typedDistance ?? distanceToCurve(picked.curve, point);
      const copy = offsetCurve(picked.curve, distance, point);
      const body = copy === undefined ? undefined : context.plans.fromCurve(copy, picked.element);
      picked = undefined;
      if (body === undefined) return hintOnly(EDIT_HINTS.nothing);
      return { ...hint(), command: add(context, body), selection: new Set() };
    },
    pointerMove: hint,
    typed: (_context, value) => {
      if (!(value > 0)) return undefined;
      typedDistance = value;
      return hint();
    },
  };
};
