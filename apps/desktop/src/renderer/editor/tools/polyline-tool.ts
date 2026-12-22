/**
 * Polyline (PL): each click adds a vertex; Enter (or leaving the tool) keeps it open, a click
 * back on the first vertex closes it. One element, so one undo step for the whole outline.
 */
import { addPlanElement, distance2, POLYLINE, type Vec2 } from "@grafita/core";
import {
  hintOnly,
  previewLine,
  previewPath,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "./tool.ts";

export const POLYLINE_HINTS = { start: "hint.polylineStart", next: "hint.polylineNext" } as const;

export const createPolylineTool = (): Tool => {
  let points: Vec2[] = [];
  const waiting = (): ToolStep => ({
    ...hintOnly(points.length === 0 ? POLYLINE_HINTS.start : POLYLINE_HINTS.next),
    anchor: points.at(-1),
  });
  const commit = (context: ToolContext, closed: boolean): ToolStep => {
    const done = points;
    points = [];
    if (done.length < (closed ? 3 : 2)) return waiting();
    return {
      ...waiting(),
      command: addPlanElement(context.levelId, POLYLINE, { points: done, closed }),
    };
  };
  return {
    start: () => {
      points = [];
      return waiting();
    },
    pointerDown: (context, point) => {
      const first = points[0];
      const last = points.at(-1);
      if (
        first !== undefined &&
        points.length > 2 &&
        distance2(first, point) <= context.toleranceMm
      ) {
        return commit(context, true);
      }
      if (last === undefined || distance2(last, point) > 0) points = [...points, point];
      return waiting();
    },
    pointerMove: (_context, cursor) => {
      const last = points.at(-1);
      if (last === undefined) return waiting();
      return { ...waiting(), preview: [...previewPath(points), previewLine(last, cursor)] };
    },
    finish: (context) => commit(context, false),
  };
};
