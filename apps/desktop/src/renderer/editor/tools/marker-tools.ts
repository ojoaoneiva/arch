/**
 * Tools of the plan markers (M5.2, M5.10): the grid axis (two clicks; labelled 1, 2, 3... after
 * the axes already on the level), the level mark (one click; it starts at the level's elevation,
 * edited in Properties), the comment (a click, then its text) and the region (a click inside a
 * closed outline fills it).
 */
import { addPlanElement, COMMENT, GRID_AXIS, LEVEL_MARK, type Vec2 } from "@grafita/core";
import { hintOnly, previewLine, type Tool, type ToolContext } from "./tool.ts";
import { createHatchTool } from "./annotation-tools.ts";
import type { HatchBoundaryFinder } from "./annotation-tools.ts";

export const MARKER_HINTS = {
  axisStart: "hint.axisStart",
  axisEnd: "hint.axisEnd",
  levelMark: "hint.levelMark",
  comment: "hint.comment",
  commentType: "hint.commentType",
} as const;

const nextAxisLabel = (context: ToolContext): string => {
  const count = [...context.model.elements.values()].filter(
    (e) => e.kind === GRID_AXIS && e.levelId === context.levelId,
  ).length;
  return String(count + 1);
};

export const createGridAxisTool = (): Tool => {
  let first: Vec2 | undefined;
  const waiting = () => ({
    ...hintOnly(first === undefined ? MARKER_HINTS.axisStart : MARKER_HINTS.axisEnd),
    anchor: first,
  });
  return {
    start: () => {
      first = undefined;
      return waiting();
    },
    pointerDown: (context, point) => {
      if (first === undefined) {
        first = point;
        return waiting();
      }
      const command = addPlanElement(context.levelId, GRID_AXIS, {
        a: first,
        b: point,
        label: nextAxisLabel(context),
      });
      first = undefined;
      return { ...waiting(), command };
    },
    pointerMove: (_context, cursor) =>
      first === undefined ? waiting() : { ...waiting(), preview: [previewLine(first, cursor)] },
    finish: () => {
      first = undefined;
      return waiting();
    },
  };
};

export const createLevelMarkTool = (): Tool => ({
  start: () => hintOnly(MARKER_HINTS.levelMark),
  pointerDown: (context, point) => ({
    ...hintOnly(MARKER_HINTS.levelMark),
    command: addPlanElement(context.levelId, LEVEL_MARK, {
      position: point,
      level: Number(context.model.levels.get(context.levelId)?.elevation ?? 0),
    }),
  }),
  pointerMove: () => hintOnly(MARKER_HINTS.levelMark),
});

export const createCommentTool = (): Tool => {
  let at: Vec2 | undefined;
  return {
    start: () => {
      at = undefined;
      return hintOnly(MARKER_HINTS.comment);
    },
    pointerDown: (_context, point) => {
      at = point;
      return { ...hintOnly(MARKER_HINTS.commentType), textEntry: true };
    },
    pointerMove: () =>
      at === undefined
        ? hintOnly(MARKER_HINTS.comment)
        : { ...hintOnly(MARKER_HINTS.commentType), textEntry: true },
    text: (context, value) => {
      const position = at;
      at = undefined;
      const text = value.trim();
      if (position === undefined || text === "") return hintOnly(MARKER_HINTS.comment);
      return {
        ...hintOnly(MARKER_HINTS.comment),
        command: addPlanElement(context.levelId, COMMENT, { position, text, hidden: false }),
      };
    },
    finish: () => {
      at = undefined;
      return hintOnly(MARKER_HINTS.comment);
    },
  };
};

export const createRegionTool = (find: HatchBoundaryFinder): Tool => createHatchTool(find, "solid");
