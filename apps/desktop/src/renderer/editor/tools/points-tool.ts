/**
 * Most drawing and modify tools are "click N points, then commit": a line is 2 points, a
 * circle 2 (center, radius), an arc 3, a rotation 3 (center, reference, target). This builds
 * such a tool from its hints, preview and commit, so each tool states only its geometry.
 */
import { equals2, type Command, type ElementId, type Vec2 } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { hintOnly, NO_PREVIEW, type Tool, type ToolContext, type ToolStep } from "./tool.ts";

export interface Committed {
  readonly command?: Command;
  readonly selection?: ReadonlySet<ElementId>;
}

export interface PointsSpec {
  /** hints[i] asks for point i; the tool commits when all points are in. */
  readonly hints: readonly string[];
  readonly preview: (
    context: ToolContext,
    points: readonly Vec2[],
    cursor: Vec2,
  ) => readonly DrawingPrimitive[];
  readonly commit: (context: ToolContext, points: readonly Vec2[]) => Committed;
  /** The last point's commit is a command on elements that the 3D view may preview (M10.8). */
  readonly ghost?: true;
  /** Points carried into the next round (a line chains from its end; copy keeps its base). */
  readonly keep?: (points: readonly Vec2[]) => readonly Vec2[];
  /** Called before the first point: undefined lets it start, a step refuses (nothing selected). */
  readonly guard?: (context: ToolContext, point: Vec2) => ToolStep | undefined;
}

/** A points tool also tells how many points it holds (typed values mean different things). */
export interface PointsTool extends Tool {
  readonly pointCount: () => number;
}

const ghostOf = (
  spec: PointsSpec,
  context: ToolContext,
  points: readonly Vec2[],
): ToolStep["ghost"] =>
  spec.ghost === true && points.length === spec.hints.length
    ? () => spec.commit(context, points).command
    : undefined;

export const createPointsTool = (spec: PointsSpec): PointsTool => {
  let points: readonly Vec2[] = [];
  const hint = (): string => spec.hints[points.length] ?? (spec.hints[0] as string);
  const waiting = (): ToolStep => ({ ...hintOnly(hint()), anchor: points.at(-1) });
  return {
    pointCount: () => points.length,
    start: () => {
      points = [];
      return waiting();
    },
    pointerDown: (context, point) => {
      if (points.length === 0) {
        const refused = spec.guard?.(context, point);
        if (refused !== undefined) return refused;
      }
      const last = points.at(-1);
      if (last !== undefined && equals2(last, point)) return waiting();
      const collected = [...points, point];
      if (collected.length < spec.hints.length) {
        points = collected;
        return waiting();
      }
      const committed = spec.commit(context, collected);
      points = spec.keep?.(collected) ?? [];
      return { ...waiting(), ...committed };
    },
    pointerMove: (context, cursor) =>
      points.length === 0
        ? { ...waiting(), preview: NO_PREVIEW }
        : {
            ...waiting(),
            preview: spec.preview(context, points, cursor),
            ghost: ghostOf(spec, context, [...points, cursor]),
          },
  };
};
