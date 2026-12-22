/**
 * Circle and arc. An arc runs counter-clockwise from `startAngle` through `sweep` radians
 * (0 < sweep < 2π). Angles are measured from +X, counter-clockwise, as everywhere in the core.
 * Under a mirror the direction flips, so the transformed arc starts at the image of the old end.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, lengthFactor, mirrors, type Affine2 } from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "./plan-geometry.ts";

export const CIRCLE = "circle";
export const ARC = "arc";

export interface CircleProps {
  readonly center: Vec2;
  readonly radius: number;
}

export interface ArcProps extends CircleProps {
  readonly startAngle: number;
  readonly sweep: number;
}

export const circleSchema = z.object({ center: pointSchema, radius: lengthSchema });

export const arcSchema = z.object({
  center: pointSchema,
  radius: lengthSchema,
  startAngle: angleSchema,
  sweep: z
    .number()
    .positive()
    .lt(2 * Math.PI),
});

const TAU = 2 * Math.PI;

/** Angle in [0, 2π). */
export const normalizeAngle = (angle: number): number => ((angle % TAU) + TAU) % TAU;

export const pointAtAngle = (center: Vec2, radius: number, angle: number): Vec2 =>
  vec2(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));

export const arcEndpoints = (arc: ArcProps): readonly [Vec2, Vec2] => [
  pointAtAngle(arc.center, arc.radius, arc.startAngle),
  pointAtAngle(arc.center, arc.radius, arc.startAngle + arc.sweep),
];

const angleOf = (center: Vec2, point: Vec2): number =>
  normalizeAngle(Math.atan2(point.y - center.y, point.x - center.x));

const transformArc = (arc: ArcProps, m: Affine2): ArcProps => {
  const center = applyAffine(m, arc.center);
  const [start, end] = arcEndpoints(arc).map((point) => applyAffine(m, point)) as [Vec2, Vec2];
  const from = mirrors(m) ? end : start;
  return {
    center,
    radius: arc.radius * lengthFactor(m),
    startAngle: angleOf(center, from),
    sweep: arc.sweep,
  };
};

export const circleDefinition: ElementDefinition = {
  kind: CIRCLE,
  schema: circleSchema,
  transform: (props, m) => {
    const circle = props as unknown as CircleProps;
    return { center: applyAffine(m, circle.center), radius: circle.radius * lengthFactor(m) };
  },
};

export const arcDefinition: ElementDefinition = {
  kind: ARC,
  schema: arcSchema,
  transform: (props, m) => ({ ...transformArc(props as unknown as ArcProps, m) }),
};

/**
 * The arc through three points (start, a point on the arc, end), or undefined when they are
 * collinear. The circle centre is where the perpendicular bisectors of the chords meet.
 */
export const arcThroughPoints = (start: Vec2, mid: Vec2, end: Vec2): ArcProps | undefined => {
  const d = 2 * (start.x * (mid.y - end.y) + mid.x * (end.y - start.y) + end.x * (start.y - mid.y));
  if (Math.abs(d) < 1e-9) return undefined;
  const s2 = start.x ** 2 + start.y ** 2;
  const m2 = mid.x ** 2 + mid.y ** 2;
  const e2 = end.x ** 2 + end.y ** 2;
  const center = vec2(
    (s2 * (mid.y - end.y) + m2 * (end.y - start.y) + e2 * (start.y - mid.y)) / d,
    (s2 * (end.x - mid.x) + m2 * (start.x - end.x) + e2 * (mid.x - start.x)) / d,
  );
  const radius = Math.hypot(start.x - center.x, start.y - center.y);
  // d > 0 means start → mid → end turns counter-clockwise.
  const [from, to] = d > 0 ? [start, end] : [end, start];
  const startAngle = angleOf(center, from);
  const sweep = normalizeAngle(angleOf(center, to) - startAngle);
  return sweep > 0 ? { center, radius, startAngle, sweep } : undefined;
};
