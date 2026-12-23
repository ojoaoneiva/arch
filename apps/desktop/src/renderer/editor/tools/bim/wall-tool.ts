/**
 * Wall (WA, M2.2, doc 08): click the start, then each next point; walls chain from the last
 * point until Esc. Junctions need nothing: the plan joins walls that share an end.
 *
 * From the first click the preview is the wall itself (M5B.10, design section 7 "Desenhar
 * parede"): its body filled and outlined at the real thickness, its length dimensioned beside
 * it and the angle it turns marked at the start.
 */
import {
  addElement,
  DEFAULT_TEXT_HEIGHT,
  newElementId,
  wallThickness,
  type Element,
  type Vec2,
  type WallTypeProps,
} from "@grafita/core";
import { dimensionPrimitives, type DrawingPrimitive } from "@grafita/views";
import { createPointsTool } from "../points-tool.ts";
import { PREVIEW_SOURCE, previewLine, type Tool, type ToolContext } from "../tool.ts";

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

/** The point `offset` mm to the left of `p` on the line a→b. */
const shifted = (a: Vec2, b: Vec2, p: Vec2, offset: number): Vec2 => {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return {
    x: p.x - ((b.y - a.y) / length) * offset,
    y: p.y + ((b.x - a.x) / length) * offset,
  };
};

/** Distance of the reference dimension beyond the wall's left face (design: 45 cm). */
export const WALL_DIMENSION_GAP = 450;
/** Radius of the angle mark at the start of the wall (design: 42 cm). */
const ANGLE_MARK = 420;

/** The angle mark at the start: from the x axis to the wall, the short way round. */
const angleMark = (a: Vec2, b: Vec2): DrawingPrimitive => {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  return {
    kind: "arc",
    source: PREVIEW_SOURCE,
    center: a,
    radius: ANGLE_MARK,
    startAngle: Math.min(0, angle),
    sweep: Math.abs(angle),
    style: "preview",
  };
};

/** The wall being drawn: body, outline, length dimension and angle mark. */
export const wallPreview = (
  context: ToolContext,
  start: Vec2,
  cursor: Vec2,
): readonly DrawingPrimitive[] => {
  if (Math.hypot(cursor.x - start.x, cursor.y - start.y) < 1) return [];
  const [left, right] = faceOffsets(context);
  const ring = [
    shifted(start, cursor, start, left),
    shifted(start, cursor, cursor, left),
    shifted(start, cursor, cursor, right),
    shifted(start, cursor, start, right),
  ];
  const outline = ring.map((p, i) => previewLine(p, ring[(i + 1) % 4] as Vec2));
  const dimension = dimensionPrimitives(
    PREVIEW_SOURCE,
    {
      points: [start, cursor],
      offset: left + WALL_DIMENSION_GAP,
      textHeight: DEFAULT_TEXT_HEIGHT,
    },
    context.formatLength,
  );
  return [
    { kind: "fill", source: PREVIEW_SOURCE, ring, tone: "surface", style: "preview" },
    ...outline,
    ...dimension,
    angleMark(start, cursor),
  ];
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
    preview: (context, [a], cursor) => wallPreview(context, a as Vec2, cursor),
    commit: (context, [a, b]) => ({
      command: addElement(wallElement(context, a as Vec2, b as Vec2)),
    }),
    keep: (points) => points.slice(-1),
  });
