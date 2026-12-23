/**
 * Annotation tools (M1.5): text (TX), dimensions (DI: linear, aligned, total, chain, auto) and
 * hatch (H). Dimensions snap to the measured points through the snap engine, which is what
 * "identifying the ends" means here: endpoints, intersections and midpoints win the cursor.
 */
import {
  addPlanElement,
  DEFAULT_TEXT_HEIGHT,
  DIMENSION,
  HATCH,
  TEXT,
  vec2,
  type HatchPattern,
  type Vec2,
} from "@grafita/core";
import { dimensionPrimitives } from "@grafita/views";
import { createPointsTool } from "./points-tool.ts";
import {
  hintOnly,
  PREVIEW_SOURCE,
  previewLine,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "./tool.ts";

export const ANNOTATION_HINTS = {
  text: "hint.textPlace",
  textType: "hint.textType",
  dimFirst: "hint.dimensionFirst",
  dimSecond: "hint.dimensionSecond",
  dimNext: "hint.dimensionNext",
  dimOffset: "hint.dimensionOffset",
  dimAuto: "hint.dimensionAuto",
  hatch: "hint.hatch",
} as const;

const H = ANNOTATION_HINTS;

/** Signed distance of p from the line first→last, positive on the left. */
export const offsetOf = (first: Vec2, last: Vec2, p: Vec2): number => {
  const length = Math.hypot(last.x - first.x, last.y - first.y);
  if (length === 0) return 0;
  return ((last.x - first.x) * (p.y - first.y) - (last.y - first.y) * (p.x - first.x)) / length;
};

const dimensionProps = (points: readonly Vec2[], cursor: Vec2) => ({
  points,
  offset: offsetOf(points[0] as Vec2, points.at(-1) as Vec2, cursor),
  textHeight: DEFAULT_TEXT_HEIGHT,
});

const previewDimension = (points: readonly Vec2[], cursor: Vec2) =>
  dimensionPrimitives(PREVIEW_SOURCE, dimensionProps(points, cursor));

/** Two measured points, then a click for the dimension line's position. */
export const createDimensionTool = (): Tool =>
  createPointsTool({
    hints: [H.dimFirst, H.dimSecond, H.dimOffset],
    preview: (_c, points, cursor) =>
      points.length === 1
        ? [previewLine(points[0] as Vec2, cursor)]
        : previewDimension(points, cursor),
    commit: (context, [a, b, at]) => ({
      command: addPlanElement(
        context.levelId,
        DIMENSION,
        dimensionProps([a as Vec2, b as Vec2], at as Vec2),
      ),
    }),
  });

/** Chain: click every point, Enter, then click where the dimension line goes. */
export const createChainDimensionTool = (): Tool => {
  let points: Vec2[] = [];
  let placing = false;
  const hint = (): string => {
    if (placing) return H.dimOffset;
    return points.length === 0 ? H.dimFirst : H.dimNext;
  };
  const waiting = (): ToolStep => ({
    ...hintOnly(hint()),
    anchor: placing ? undefined : points.at(-1),
  });
  return {
    start: () => {
      points = [];
      placing = false;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (!placing) {
        points = [...points, point];
        return waiting();
      }
      const command = addPlanElement(context.levelId, DIMENSION, dimensionProps(points, point));
      points = [];
      placing = false;
      return { ...waiting(), command };
    },
    pointerMove: (_c, cursor) => {
      if (points.length === 0) return waiting();
      if (placing) return { ...waiting(), preview: previewDimension(points, cursor) };
      const last = points.at(-1) as Vec2;
      const preview =
        points.length > 1 ? previewDimension([...points, cursor], vec2(last.x, last.y)) : [];
      return { ...waiting(), preview: [...preview, previewLine(last, cursor)] };
    },
    finish: () => {
      if (points.length >= 2 && !placing) {
        placing = true;
        return { ...waiting(), preview: previewDimension(points, points.at(-1) as Vec2) };
      }
      points = [];
      placing = false;
      return waiting();
    },
  };
};

/** Text: click the anchor, then type the text in the field and press Enter. */
export const createTextTool = (): Tool => {
  let at: Vec2 | undefined;
  return {
    start: () => {
      at = undefined;
      return hintOnly(H.text);
    },
    pointerDown: (_c, point) => {
      at = point;
      return { ...hintOnly(H.textType), textEntry: true };
    },
    pointerMove: () =>
      at === undefined ? hintOnly(H.text) : { ...hintOnly(H.textType), textEntry: true },
    text: (context: ToolContext, value: string) => {
      const position = at;
      at = undefined;
      const text = value.trim();
      if (position === undefined || text === "") return hintOnly(H.text);
      return {
        ...hintOnly(H.text),
        command: addPlanElement(context.levelId, TEXT, {
          position,
          text,
          height: DEFAULT_TEXT_HEIGHT,
          rotation: 0,
        }),
      };
    },
    finish: () => {
      at = undefined;
      return hintOnly(H.text);
    },
  };
};

export const HATCH_DEFAULT_SPACING = 100;

/** Hatch: click inside a closed outline (closed polyline, rectangle, polygon, circle). */
export const createHatchTool = (
  findBoundary: HatchBoundaryFinder,
  pattern: HatchPattern = "lines",
): Tool => {
  let spacing = HATCH_DEFAULT_SPACING;
  return {
    start: () => hintOnly(H.hatch),
    pointerDown: (context, point) => {
      const boundary = findBoundary(context, point);
      if (boundary === undefined) return hintOnly("hint.editNothing");
      return {
        ...hintOnly(H.hatch),
        command: addPlanElement(context.levelId, HATCH, {
          boundary,
          pattern,
          angle: Math.PI / 4,
          spacing,
        }),
      };
    },
    pointerMove: () => hintOnly(H.hatch),
    typed: (_c, value) => {
      if (!(value > 0)) return undefined;
      spacing = value;
      return hintOnly(H.hatch);
    },
  };
};

export type HatchBoundaryFinder = (
  context: ToolContext,
  point: Vec2,
) => readonly Vec2[] | undefined;
