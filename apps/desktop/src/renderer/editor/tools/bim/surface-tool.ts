/**
 * Slab (SB), floor and ceiling (M2.4): click the corners and press Enter, or click the first
 * corner again to close. Enter after a single click inside a room takes the room's outline,
 * so a floor fills a room in one click and one key.
 */
import {
  addElement,
  distance2,
  newElementId,
  SURFACE_DEFAULTS,
  type SURFACE_KINDS,
  type Vec2,
} from "@grafita/core";
import { closedRegions } from "@grafita/views";
import { pointInRing } from "@grafita/geometry";
import {
  hintOnly,
  previewLine,
  previewPath,
  type Tool,
  type ToolContext,
  type ToolStep,
} from "../tool.ts";

export const SURFACE_HINTS = { start: "hint.surfaceStart", next: "hint.surfaceNext" } as const;

type SurfaceKind = (typeof SURFACE_KINDS)[number];

export const createSurfaceTool = (kind: SurfaceKind): Tool => {
  let points: Vec2[] = [];
  const waiting = (): ToolStep => ({
    ...hintOnly(points.length === 0 ? SURFACE_HINTS.start : SURFACE_HINTS.next),
    anchor: points.at(-1),
  });
  const add = (context: ToolContext, boundary: readonly Vec2[]): ToolStep => {
    points = [];
    const props = { ...SURFACE_DEFAULTS[kind], boundary };
    return {
      ...waiting(),
      command: addElement({ id: newElementId(), kind, levelId: context.levelId, props }),
    };
  };
  const commit = (context: ToolContext): ToolStep => {
    if (points.length >= 3) return add(context, points);
    const seed = points[0];
    const region =
      seed === undefined
        ? undefined
        : closedRegions(context.model, context.levelId).find((r) => pointInRing(seed, r));
    if (region !== undefined) return add(context, region);
    points = [];
    return waiting();
  };
  return {
    start: () => {
      points = [];
      return waiting();
    },
    pointerDown: (context, point) => {
      const first = points[0];
      if (
        first !== undefined &&
        points.length > 2 &&
        distance2(first, point) <= context.toleranceMm
      ) {
        return commit(context);
      }
      points = [...points, point];
      return waiting();
    },
    pointerMove: (_context, cursor) => {
      const last = points.at(-1);
      if (last === undefined) return waiting();
      return { ...waiting(), preview: [...previewPath(points), previewLine(last, cursor)] };
    },
    finish: (context) => commit(context),
  };
};
