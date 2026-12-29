/**
 * Slabs, floors and ceilings (M2.4): a closed plan boundary with a thickness, placed relative to
 * the level. `offset` is the height of the top face above the level for slabs and floors, and of
 * the bottom face for ceilings, so a ceiling at 2600 hangs 2.60 m above the floor.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { mapPoints, pointSchema } from "../elements/plan-geometry.ts";
import { materialIdSchema } from "./paint.ts";

export const SLAB = "slab";
export const FLOOR = "floor";
export const CEILING = "ceiling";
export const SURFACE_KINDS = [SLAB, FLOOR, CEILING] as const;
export const SURFACE_MAX_POINTS = 10_000;

export interface SurfaceProps {
  readonly boundary: readonly Vec2[];
  readonly thickness: number;
  readonly offset: number;
  /**
   * A slab's parapet (platibanda, M5C.9): a low wall along the edge, standing on the slab's
   * top face this high; none when absent or 0. A roof slab usually has one of 1.10 m.
   */
  readonly parapet?: number | undefined;
  /** The parapet's thickness, inwards from the edge (150 mm when absent). */
  readonly parapetThickness?: number | undefined;
  /** The material painted over the whole piece (M10.12). */
  readonly finish?: string | undefined;
}

export const DEFAULT_PARAPET_THICKNESS = 150;

/** Twice the signed area of a closed polygon (shoelace formula); zero when degenerate. */
export const signedArea2 = (points: readonly Vec2[]): number => {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i] as Vec2;
    const b = points[(i + 1) % points.length] as Vec2;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum;
};

export const surfaceSchema = z.object({
  boundary: z
    .array(pointSchema)
    .min(3)
    .max(SURFACE_MAX_POINTS)
    .refine((points) => Math.abs(signedArea2(points)) > 1, { error: "degenerate boundary" }),
  thickness: z.number().positive().max(10_000),
  offset: z.number().min(-100_000).max(100_000),
  parapet: z.number().min(0).max(10_000).optional(),
  parapetThickness: z.number().positive().max(2_000).optional(),
  finish: materialIdSchema.optional(),
});

const surfaceDefinition = (kind: string): ElementDefinition => ({
  kind,
  heightProp: "offset",
  schema: surfaceSchema,
  transform: (props, m) => {
    const surface = props as unknown as SurfaceProps;
    return { ...surface, boundary: mapPoints(surface.boundary, m) };
  },
});

export const slabDefinition = surfaceDefinition(SLAB);
export const floorDefinition = surfaceDefinition(FLOOR);
export const ceilingDefinition = surfaceDefinition(CEILING);

/** Doc 07 defaults: a 12 cm slab, a 2 cm floor finish, a plaster ceiling at 2.60 m. */
export const SURFACE_DEFAULTS: Readonly<
  Record<(typeof SURFACE_KINDS)[number], Omit<SurfaceProps, "boundary">>
> = {
  slab: { thickness: 120, offset: 0 },
  floor: { thickness: 20, offset: 20 },
  ceiling: { thickness: 15, offset: 2600 },
};
