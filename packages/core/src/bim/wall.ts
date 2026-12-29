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
import {
  LAYER_FILLS,
  LAYER_ROLES,
  WALL_MATERIALS,
  type WallLayer,
} from "../model/standard-types.ts";
import { plainText } from "../views/view-schemas.ts";
import { pointSchema } from "../elements/plan-geometry.ts";
import { materialIdSchema } from "./paint.ts";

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
  /**
   * A composition of its own (board "Parede com camadas", rule 1): edited in this wall, it
   * replaces its type's layers until saved as a type or dropped ("Voltar ao tipo").
   */
  readonly layers?: readonly WallLayer[] | undefined;
  /** What each face shows where no room paints it (M10.12), looking from start to end. */
  readonly leftMaterial?: string | undefined;
  readonly rightMaterial?: string | undefined;
}

export const wallLayerSchema = z.object({
  material: z.enum(WALL_MATERIALS),
  thickness: z.number().positive().max(5000),
  role: z.enum(LAYER_ROLES).optional(),
  name: plainText(40).optional(),
  fill: z.enum(LAYER_FILLS).optional(),
});

const layersSchema = z.array(wallLayerSchema).min(1).max(WALL_MAX_LAYERS);

export const wallSchema = z
  .object({
    start: pointSchema,
    end: pointSchema,
    typeId: z.uuid().transform((v) => v as TypeId),
    height: z.number().positive().max(WALL_MAX_HEIGHT),
    baseOffset: z.number().min(-WALL_MAX_HEIGHT).max(WALL_MAX_HEIGHT),
    alignment: z.enum(WALL_ALIGNMENTS),
    layers: layersSchema.optional(),
    leftMaterial: materialIdSchema.optional(),
    rightMaterial: materialIdSchema.optional(),
  })
  .refine((wall) => !equals2(wall.start, wall.end), { error: "zero-length wall" });

export interface WallTypeProps {
  readonly layers: readonly WallLayer[];
}

export const wallTypeSchema = z.object({ layers: layersSchema });

/** The layers a wall is built of: its own composition, or its type's. */
export const wallLayers = (
  props: WallProps,
  type: WallTypeProps | undefined,
): readonly WallLayer[] | undefined => props.layers ?? type?.layers;

/** Total thickness of a wall type, in millimetres. */
export const wallThickness = (type: WallTypeProps): number =>
  type.layers.reduce((sum, layer) => sum + layer.thickness, 0);

const MIRRORED_ALIGNMENT: Readonly<Record<WallAlignment, WallAlignment>> = {
  center: "center",
  left: "right",
  right: "left",
};

/** A mirror turns the left face into the right one, and its paint with it. */
const mirroredPaint = ({ leftMaterial, rightMaterial }: WallProps): Partial<WallProps> => ({
  ...(leftMaterial === undefined && rightMaterial === undefined
    ? {}
    : { leftMaterial: rightMaterial, rightMaterial: leftMaterial }),
});

export const wallDefinition: ElementDefinition = {
  kind: WALL,
  heightProp: "baseOffset",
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
      // Its own layers run from the left face, which a mirror turns into the right one.
      ...(wall.layers !== undefined && mirrors(m) ? { layers: [...wall.layers].reverse() } : {}),
      ...(mirrors(m) ? mirroredPaint(wall) : {}),
    };
  },
  references: (props) => ({ elements: [], types: [(props as unknown as WallProps).typeId] }),
};
