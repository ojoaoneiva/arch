/**
 * The wall (M2.2, doc 04): an axis from `start` to `end`, a wall type that gives its layers, a
 * height and a base offset above its level. `alignment` says where the axis sits in the
 * thickness: in the centre, on the left face or on the right face (looking from start to end).
 * Junctions with other walls are not stored: geometry derives them from the axes (doc 05).
 */
import { z } from "zod";
import type { TypeId } from "../ids.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, mirrors } from "../transform2.ts";
import { equals2, type Vec2 } from "../vector.ts";
import { WALL_MATERIALS, type WallLayer } from "../model/standard-types.ts";
import { pointSchema } from "../elements/plan-geometry.ts";

export const WALL = "wall";
export const WALL_ALIGNMENTS = ["center", "left", "right"] as const;
export type WallAlignment = (typeof WALL_ALIGNMENTS)[number];

/** Default height of a new wall: 2.80 m, a common floor-to-floor in Brazilian houses. */
export const DEFAULT_WALL_HEIGHT = 2800;
export const WALL_MAX_HEIGHT = 100_000;
export const WALL_MAX_LAYERS = 20;

export interface WallProps {
  readonly start: Vec2;
  readonly end: Vec2;
  readonly typeId: TypeId;
  readonly height: number;
  readonly baseOffset: number;
  readonly alignment: WallAlignment;
}

export const wallSchema = z
  .object({
    start: pointSchema,
    end: pointSchema,
    typeId: z.uuid().transform((v) => v as TypeId),
    height: z.number().positive().max(WALL_MAX_HEIGHT),
    baseOffset: z.number().min(-WALL_MAX_HEIGHT).max(WALL_MAX_HEIGHT),
    alignment: z.enum(WALL_ALIGNMENTS),
  })
  .refine((wall) => !equals2(wall.start, wall.end), { error: "zero-length wall" });

export interface WallTypeProps {
  readonly layers: readonly WallLayer[];
}

export const wallTypeSchema = z.object({
  layers: z
    .array(
      z.object({ material: z.enum(WALL_MATERIALS), thickness: z.number().positive().max(5000) }),
    )
    .min(1)
    .max(WALL_MAX_LAYERS),
});

/** Total thickness of a wall type, in millimetres. */
export const wallThickness = (type: WallTypeProps): number =>
  type.layers.reduce((sum, layer) => sum + layer.thickness, 0);

const MIRRORED_ALIGNMENT: Readonly<Record<WallAlignment, WallAlignment>> = {
  center: "center",
  left: "right",
  right: "left",
};

export const wallDefinition: ElementDefinition = {
  kind: WALL,
  schema: wallSchema,
  typeSchema: wallTypeSchema,
  // A mirror turns the left face into the right one: the alignment follows the face.
  transform: (props, m) => {
    const wall = props as unknown as WallProps;
    return {
      ...wall,
      start: applyAffine(m, wall.start),
      end: applyAffine(m, wall.end),
      alignment: mirrors(m) ? MIRRORED_ALIGNMENT[wall.alignment] : wall.alignment,
    };
  },
  references: (props) => ({ elements: [], types: [(props as unknown as WallProps).typeId] }),
};
