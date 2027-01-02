/**
 * Slab (SB), floor, ceiling (M2.4) and pool (M11.12): click the corners and press Enter, or click the first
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

/** The outline of the room around a point. */
const roomAt = (context: ToolContext, seed: Vec2 | undefined): readonly Vec2[] | undefined =>
  seed === undefined
    ? undefined
    : closedRegions(context.model, context.levelId).find((r) => pointInRing(seed, r));

/** A closed outline of any kind, over the props it starts with (M11.12 adds the pool). */
export function createSurfaceTool(kind: SurfaceKind): Tool;
export function createSurfaceTool(kind: string, defaults: object): Tool;
export function createSurfaceTool(
  kind: string,
  defaults: object = SURFACE_DEFAULTS[kind as SurfaceKind],
): Tool {
  let points: Vec2[] = [];
  const waiting = (): ToolStep => ({
    ...hintOnly(points.length === 0 ? SURFACE_HINTS.start : SURFACE_HINTS.next),
    anchor: points.at(-1),
  });
  const add = (context: ToolContext, boundary: readonly Vec2[]): ToolStep => {
    points = [];
    const props = { ...defaults, boundary };
    return {
      ...waiting(),
      command: addElement({ id: newElementId(), kind, levelId: context.levelId, props }),
    };
  };
  const commit = (context: ToolContext): ToolStep => {
    const outline = points.length >= 3 ? points : roomAt(context, points[0]);
    if (outline !== undefined) return add(context, outline);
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
}
