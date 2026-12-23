/**
 * Wall (WA, M2.2, doc 08): click the start, then each next point; walls chain from the last
 * point until Esc. Junctions need nothing: the plan joins walls that share an end. The preview
 * shows both faces, so the thickness is visible while drawing.
 */
import {
  addElement,
  newElementId,
  wallThickness,
  type Element,
  type Vec2,
  type WallTypeProps,
} from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { createPointsTool } from "../points-tool.ts";
import { previewLine, type Tool, type ToolContext } from "../tool.ts";

export const WALL_HINTS = { start: "hint.wallStart", next: "hint.wallNext" } as const;

const thicknessOf = (context: ToolContext): number => {
  const type = context.model.types.get(context.defaults.wallTypeId)?.props as
    WallTypeProps | undefined;
  return type === undefined ? 150 : wallThickness(type);
};

/** Offsets of the left and right faces from the axis for the current alignment. */
export const faceOffsets = (context: ToolContext): readonly [number, number] => {
  const t = thicknessOf(context);
  const alignment = context.defaults.wallAlignment;
  if (alignment === "left") return [0, -t];
  if (alignment === "right") return [t, 0];
  return [t / 2, -t / 2];
};

const offsetLine = (a: Vec2, b: Vec2, offset: number): DrawingPrimitive => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (-(b.y - a.y) / length) * offset;
  const ny = ((b.x - a.x) / length) * offset;
  return previewLine({ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny });
};

export const wallElement = (context: ToolContext, start: Vec2, end: Vec2): Element => ({
  id: newElementId(),
  kind: "wall",
  levelId: context.levelId,
  props: {
    start,
    end,
    typeId: context.defaults.wallTypeId,
    height: context.defaults.wallHeight,
    baseOffset: 0,
    alignment: context.defaults.wallAlignment,
  },
});

export const createWallTool = (): Tool =>
  createPointsTool({
    hints: [WALL_HINTS.start, WALL_HINTS.next],
    preview: (context, [a], cursor) => {
      const start = a as Vec2;
      const [left, right] = faceOffsets(context);
      return [offsetLine(start, cursor, left), offsetLine(start, cursor, right)];
    },
    commit: (context, [a, b]) => ({
      command: addElement(wallElement(context, a as Vec2, b as Vec2)),
    }),
    keep: (points) => points.slice(-1),
  });
