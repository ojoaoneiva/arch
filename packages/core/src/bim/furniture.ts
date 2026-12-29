/**
 * Parametric furniture and fixtures (M2.10, doc 07): one family draws both the plan symbol and
 * the 3D volume from the same parameters (decided 2026-12-22). The core stores which family,
 * its parameters, and where it stands; families live in the views package.
 *
 * Placement like a block insert without scale: mirror across the local x axis, rotate, move.
 * `elevation` lifts it above the level (a wall cabinet, a sink on a counter).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, mirrors, type Affine2 } from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "../elements/plan-geometry.ts";
import { materialIdSchema } from "./paint.ts";

export const FURNITURE = "furniture";
export const FURNITURE_MAX_PARAMS = 50;

export type FurnitureParam = number | boolean | string;

export interface FurnitureProps {
  readonly family: string;
  readonly params: Readonly<Record<string, FurnitureParam>>;
  readonly position: Vec2;
  readonly rotation: number;
  readonly mirrored: boolean;
  readonly elevation: number;
  /** The material painted over the whole piece (M10.12). */
  readonly finish?: string | undefined;
}

const paramSchema = z.union([z.number().min(-1e6).max(1e6), z.boolean(), z.string().max(100)]);

export const furnitureSchema = z.object({
  family: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  params: z
    .record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,31}$/), paramSchema)
    .refine((params) => Object.keys(params).length <= FURNITURE_MAX_PARAMS),
  position: pointSchema,
  rotation: angleSchema,
  mirrored: z.boolean(),
  elevation: z.number().min(-100_000).max(100_000),
  finish: materialIdSchema.optional(),
});

/** Position, rotation and mirror of a placed element (furniture, joinery) under a transform. */
export const transformPlacement = <
  P extends { readonly position: Vec2; readonly rotation: number; readonly mirrored: boolean },
>(
  p: P,
  m: Affine2,
): P => {
  const axis = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const image = vec2(m.a * axis.x + m.c * axis.y, m.b * axis.x + m.d * axis.y);
  return {
    ...p,
    position: applyAffine(m, p.position),
    rotation: Math.atan2(image.y, image.x),
    mirrored: p.mirrored !== mirrors(m),
  };
};

export const furnitureDefinition: ElementDefinition = {
  kind: FURNITURE,
  heightProp: "elevation",
  schema: furnitureSchema,
  transform: (props, m) =>
    transformPlacement(props as unknown as FurnitureProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
