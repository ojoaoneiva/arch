/**
 * Move (MV): click a base point, then the destination. Moves the selection, or, with nothing
 * selected, the element under the base point. One undo step for all moved elements.
 */
import {
  add2,
  equals2,
  moveElement,
  sub2,
  transaction,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import { pickElement, type DrawingPrimitive } from "@grafita/views";
import { hintOnly, PREVIEW_SOURCE, type Tool, type ToolContext } from "./tool.ts";

export const MOVE_HINTS = { base: "hint.moveBase", target: "hint.moveTarget" } as const;

const targetsAt = (context: ToolContext, point: Vec2): ReadonlySet<ElementId> => {
  if (context.selection.size > 0) return context.selection;
  const id = pickElement(context.primitives, point, context.toleranceMm);
  return new Set(id === undefined ? [] : [id]);
};

const translated = (
  primitives: readonly DrawingPrimitive[],
  ids: ReadonlySet<ElementId>,
  delta: Vec2,
): DrawingPrimitive[] =>
  primitives
    .filter((p) => ids.has(p.source))
    .map((p) => ({ ...p, source: PREVIEW_SOURCE, a: add2(p.a, delta), b: add2(p.b, delta) }));

export const createMoveTool = (): Tool => {
  let base: Vec2 | undefined;
  let moving: ReadonlySet<ElementId> = new Set();
  return {
    start: () => hintOnly(MOVE_HINTS.base),
    pointerDown: (context, point) => {
      if (base === undefined) {
        moving = targetsAt(context, point);
        if (moving.size === 0) return hintOnly(MOVE_HINTS.base);
        base = point;
        return { ...hintOnly(MOVE_HINTS.target), selection: moving };
      }
      const delta = sub2(point, base);
      base = undefined;
      if (equals2(delta, { x: 0, y: 0 })) return hintOnly(MOVE_HINTS.base);
      const commands = [...moving].map((id) => moveElement(id, delta));
      return { ...hintOnly(MOVE_HINTS.base), command: transaction("move", commands) };
    },
    pointerMove: (context, point) =>
      base === undefined
        ? hintOnly(MOVE_HINTS.base)
        : {
            hintKey: MOVE_HINTS.target,
            preview: translated(context.primitives, moving, sub2(point, base)),
          },
  };
};
