/**
 * Annotation kinds (M1.5): text, dimension chains and hatches. Sizes are in model millimetres
 * (a 2.5 mm text at 1:50 is 125 mm tall on the plan); views turn them into primitives.
 *
 * - text: an anchor, the string, its height and rotation;
 * - dimension: a chain of measured points along the direction from the first to the last,
 *   drawn on a line `offset` mm to the left of that direction (negative = right);
 * - hatch: a closed boundary filled with parallel lines (`angle`, `spacing`), twice for cross.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, lengthFactor, mirrors, type Affine2 } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, mapPoints, pointSchema } from "./plan-geometry.ts";

export const TEXT = "text";
export const DIMENSION = "dimension";
export const HATCH = "hatch";

export const TEXT_MAX_LENGTH = 1000;
export const DIMENSION_MAX_POINTS = 1000;
export const HATCH_MAX_POINTS = 100_000;
/** Default text height: 2.5 mm on paper at 1:50. */
export const DEFAULT_TEXT_HEIGHT = 125;

/** Control characters other than tab and line feed (codes 0-31 and 127). */
const isControl = (char: string): boolean => {
  const code = char.charCodeAt(0);
  return (code < 32 && code !== 9 && code !== 10) || code === 127;
};

export interface TextProps {
  readonly position: Vec2;
  readonly text: string;
  readonly height: number;
  readonly rotation: number;
  /** Titles are bold (M5B.8). */
  readonly bold?: boolean | undefined;
}

export const textSchema = z.object({
  position: pointSchema,
  // Plain text only: no control characters (it is drawn, never parsed as markup).
  text: z
    .string()
    .min(1)
    .max(TEXT_MAX_LENGTH)
    .refine((s) => !Array.from(s).some(isControl)),
  height: lengthSchema,
  rotation: angleSchema,
  bold: z.boolean().optional(),
});

export interface DimensionProps {
  readonly points: readonly Vec2[];
  readonly offset: number;
  readonly textHeight: number;
}

export const dimensionSchema = z.object({
  points: z.array(pointSchema).min(2).max(DIMENSION_MAX_POINTS),
  offset: z.number().min(-1e6).max(1e6),
  textHeight: lengthSchema,
});

/** `solid`: a filled region (região, M5.2) with no lines. */
export type HatchPattern = "lines" | "cross" | "solid";

export interface HatchProps {
  readonly boundary: readonly Vec2[];
  readonly pattern: HatchPattern;
  readonly angle: number;
  readonly spacing: number;
}

export const hatchSchema = z.object({
  boundary: z.array(pointSchema).min(3).max(HATCH_MAX_POINTS),
  pattern: z.enum(["lines", "cross", "solid"]),
  angle: angleSchema,
  spacing: lengthSchema.min(1),
});

const angleUnder = (m: Affine2, angle: number): number => {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  return Math.atan2(m.b * x + m.d * y, m.a * x + m.c * y);
};

export const textDefinition: ElementDefinition = {
  kind: TEXT,
  schema: textSchema,
  transform: (props, m) => {
    const p = props as unknown as TextProps;
    // A mirrored text keeps reading left to right: only its anchor and direction move.
    const rotation = angleUnder(m, p.rotation) + (mirrors(m) ? Math.PI : 0);
    return {
      ...p,
      position: applyAffine(m, p.position),
      height: p.height * lengthFactor(m),
      rotation: Math.atan2(Math.sin(rotation), Math.cos(rotation)),
    };
  },
};

export const dimensionDefinition: ElementDefinition = {
  kind: DIMENSION,
  schema: dimensionSchema,
  transform: (props, m) => {
    const p = props as unknown as DimensionProps;
    const k = lengthFactor(m);
    // A mirror swaps left and right of the chain's direction.
    return { ...p, points: mapPoints(p.points, m), offset: p.offset * k * (mirrors(m) ? -1 : 1) };
  },
};

export const hatchDefinition: ElementDefinition = {
  kind: HATCH,
  schema: hatchSchema,
  transform: (props, m) => {
    const p = props as unknown as HatchProps;
    return {
      ...p,
      boundary: mapPoints(p.boundary, m),
      angle: Math.atan2(Math.sin(angleUnder(m, p.angle)), Math.cos(angleUnder(m, p.angle))),
      spacing: p.spacing * lengthFactor(m),
    };
  },
};
