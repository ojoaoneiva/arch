/**
 * Structure (M5.11): columns (pilares, round or rectangular) and isolated footings (sapatas).
 * Both are placed by a point and a rotation; their plan and 3D are derived (views package).
 * A footing's `top` is measured from the level, usually below it (-500 mm).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, type Affine2 } from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "../elements/plan-geometry.ts";
import { materialIdSchema } from "./paint.ts";

export const COLUMN = "column";
export const FOUNDATION = "foundation";
export const COLUMN_SHAPES = ["rectangle", "circle"] as const;
export type ColumnShape = (typeof COLUMN_SHAPES)[number];
export const STRUCTURE_MATERIALS = ["concrete", "steel", "wood"] as const;
export type StructureMaterial = (typeof STRUCTURE_MATERIALS)[number];

export interface ColumnProps {
  readonly position: Vec2;
  readonly rotation: number;
  readonly shape: ColumnShape;
  /** Along the column's x axis; the diameter of a round one. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly baseOffset: number;
  readonly material: StructureMaterial;
  /** The material painted over the whole piece (M10.12). */
  readonly finish?: string | undefined;
}

export interface FoundationProps {
  readonly position: Vec2;
  readonly rotation: number;
  readonly width: number;
  readonly depth: number;
  readonly thickness: number;
  /** Top face relative to the level (negative below it). */
  readonly top: number;
  /** The material painted over the whole piece (M10.12). */
  readonly finish?: string | undefined;
}

const offsetSchema = z.number().min(-100_000).max(100_000);

export const columnSchema = z.object({
  position: pointSchema,
  rotation: angleSchema,
  shape: z.enum(COLUMN_SHAPES),
  width: lengthSchema,
  depth: lengthSchema,
  height: lengthSchema,
  baseOffset: offsetSchema,
  material: z.enum(STRUCTURE_MATERIALS),
  finish: materialIdSchema.optional(),
});

export const foundationSchema = z.object({
  position: pointSchema,
  rotation: angleSchema,
  width: lengthSchema,
  depth: lengthSchema,
  thickness: lengthSchema,
  top: offsetSchema,
  finish: materialIdSchema.optional(),
});

/** Moves the point and turns the rotation with the transform (mirror included). */
export const placedTransform = <P extends { readonly position: Vec2; readonly rotation: number }>(
  p: P,
  m: Affine2,
): P => {
  const axis = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const image = vec2(m.a * axis.x + m.c * axis.y, m.b * axis.x + m.d * axis.y);
  return { ...p, position: applyAffine(m, p.position), rotation: Math.atan2(image.y, image.x) };
};

const placed: ElementDefinition["transform"] = (props, m) =>
  placedTransform(props as unknown as ColumnProps, m) as unknown as Readonly<
    Record<string, unknown>
  >;

export const columnDefinition: ElementDefinition = {
  kind: COLUMN,
  heightProp: "baseOffset",
  schema: columnSchema,
  transform: placed,
};

export const foundationDefinition: ElementDefinition = {
  kind: FOUNDATION,
  heightProp: "top",
  schema: foundationSchema,
  transform: placed,
};
