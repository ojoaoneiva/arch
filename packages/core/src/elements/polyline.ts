/**
 * Polyline: connected straight segments, open or closed. Rectangles and regular polygons are
 * closed polylines (M1.1), so every tool that works on polylines works on them too.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { equals2, type Vec2 } from "../vector.ts";
import { mapPoints, pointSchema } from "./plan-geometry.ts";

export const POLYLINE = "polyline";

/** A plan drawing of a big project stays far below this; it bounds memory on hostile files. */
export const POLYLINE_MAX_POINTS = 100_000;

export interface PolylineProps {
  readonly points: readonly Vec2[];
  readonly closed: boolean;
}

const noRepeatedPoints = (points: readonly Vec2[]): boolean =>
  points.every((point, i) => i === 0 || !equals2(point, points[i - 1] ?? point, 1e-9));

export const polylineSchema = z
  .object({ points: z.array(pointSchema).min(2).max(POLYLINE_MAX_POINTS), closed: z.boolean() })
  .refine((p) => noRepeatedPoints(p.points), { error: "repeated consecutive point" })
  .refine((p) => !p.closed || p.points.length >= 3, { error: "closed polyline needs 3 points" });

export const polylineDefinition: ElementDefinition = {
  kind: POLYLINE,
  schema: polylineSchema,
  transform: (props, m) => {
    const polyline = props as unknown as PolylineProps;
    return { points: mapPoints(polyline.points, m), closed: polyline.closed };
  },
};

/** Segments of a polyline, including the closing one. */
export const polylineSegments = (polyline: PolylineProps): readonly (readonly [Vec2, Vec2])[] => {
  const { points, closed } = polyline;
  const segments: (readonly [Vec2, Vec2])[] = [];
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a !== undefined && b !== undefined) segments.push([a, b]);
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (closed && first !== undefined && last !== undefined) segments.push([last, first]);
  return segments;
};
