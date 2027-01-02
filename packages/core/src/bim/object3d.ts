/**
 * Imported 3D object (M4.11, ADR-036): fixed geometry from SketchUp kept in a mesh asset, with
 * its footprint outline worked out once at import (in the worker) and stored. Only placement
 * and the name are edited; real parameters belong to native elements such as joinery.
 *
 * Local frame: the outline and the mesh are centred on their footprint, z = 0 at their lowest
 * point. Placed like a block insert: mirror across the local x axis, rotate, move.
 */
import { z } from "zod";
import type { AssetId } from "../ids.ts";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, pointSchema } from "../elements/plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";
import { MESH_LIMITS } from "../mesh/mesh-asset.ts";
import { transformPlacement } from "./furniture.ts";

export const OBJECT3D = "object3d";
export const OBJECT3D_MAX_OUTLINE = 512;

export interface Object3dProps {
  readonly name: string;
  readonly assetId: AssetId;
  readonly position: Vec2;
  readonly rotation: number;
  readonly mirrored: boolean;
  readonly elevation: number;
  /** Footprint seen from above, local coordinates, counter-clockwise. */
  readonly outline: readonly Vec2[];
  /** Height of the object: its highest point above its lowest. */
  readonly height: number;
  /**
   * The material given to each of the mesh's groups, by its index ("0"), or `hidden`; a group
   * without one keeps the colour it had in the file (M11.15).
   */
  readonly materials?: Readonly<Record<string, string>> | undefined;
}

/** In place of a material: the group is not drawn (a stand-in figure, a stray plane). */
export const HIDDEN_GROUP = "hidden";

export const object3dSchema = z.object({
  name: plainText(100),
  assetId: z.uuid().transform((v) => v as AssetId),
  position: pointSchema,
  rotation: angleSchema,
  mirrored: z.boolean(),
  elevation: z.number().min(-100_000).max(100_000),
  outline: z.array(pointSchema).min(3).max(OBJECT3D_MAX_OUTLINE).readonly(),
  height: z.number().min(0).max(1_000_000),
  materials: z
    .record(z.string().regex(/^\d{1,3}$/), plainText(80))
    .refine((m) => Object.keys(m).length <= MESH_LIMITS.groups, "too-many-groups")
    .optional(),
});

export const object3dDefinition: ElementDefinition = {
  kind: OBJECT3D,
  heightProp: "elevation",
  schema: object3dSchema,
  transform: (props, m) =>
    transformPlacement(props as unknown as Object3dProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
