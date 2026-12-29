/**
 * The room (M2.5, doc 04): a name and a point inside it. Its boundary is not stored: geometry
 * finds the region enclosed by walls around the point, so the room follows the walls.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "../elements/plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";
import { wallMaterialsSchema, type WallMaterials } from "./paint.ts";

export const ROOM = "room";
export const ROOM_NAME_MAX = 100;

export const CEILING_FINISHES = ["gypsum", "wood", "drop", "exposed"] as const;

/** Finish codes of the room (M3.8): each refers to the project's list of finishes. */
export interface RoomFinishes {
  readonly floor?: string | undefined;
  readonly wall?: string | undefined;
  readonly ceiling?: string | undefined;
  readonly baseboard?: string | undefined;
}

export interface RoomProps {
  readonly seed: Vec2;
  readonly name: string;
  readonly number: string;
  readonly finishes?: RoomFinishes | undefined;
  /** Finished floor level relative to the level, in millimetres (shown as -0,02). */
  readonly floorLevel?: number | undefined;
  /** Ceiling height above the finished floor (pé-direito), in millimetres. */
  readonly ceilingHeight?: number | undefined;
  readonly ceilingFinish?: (typeof CEILING_FINISHES)[number] | undefined;
  /** Where the name and area are written (M5B.9); at the seed when absent. */
  readonly label?: Vec2 | undefined;
  /**
   * Library finish materials (M5B.21; the content library's PBR materials since M8): the
   * floor's draws its pattern in plan.
   */
  readonly floorMaterial?: string | undefined;
  readonly wallMaterial?: string | undefined;
  readonly ceilingMaterial?: string | undefined;
  /** Walls painted apart from the others (M10.12): the wall's id and its material. */
  readonly wallMaterials?: WallMaterials | undefined;
  /**
   * Whether the plan draws the floor's tiles (M10.3): only wet areas do. Absent, the room's name
   * decides (views, wet-area.ts).
   */
  readonly wetArea?: boolean | undefined;
  /** Where the floor's pattern starts (M10.4); the project's origin when absent. */
  readonly patternOrigin?: Vec2 | undefined;
}

const code = plainText(10).optional();

export const roomSchema = z.object({
  seed: pointSchema,
  name: plainText(ROOM_NAME_MAX).pipe(z.string().min(1)),
  number: plainText(20),
  finishes: z.object({ floor: code, wall: code, ceiling: code, baseboard: code }).optional(),
  floorLevel: z.number().min(-100_000).max(100_000).optional(),
  ceilingHeight: z.number().positive().max(100_000).optional(),
  ceilingFinish: z.enum(CEILING_FINISHES).optional(),
  label: pointSchema.optional(),
  floorMaterial: plainText(48).optional(),
  wallMaterial: plainText(48).optional(),
  ceilingMaterial: plainText(48).optional(),
  wallMaterials: wallMaterialsSchema.optional(),
  wetArea: z.boolean().optional(),
  patternOrigin: pointSchema.optional(),
});

export const roomDefinition: ElementDefinition = {
  kind: ROOM,
  schema: roomSchema,
  transform: (props, m) => {
    const room = props as unknown as RoomProps;
    const label = room.label === undefined ? {} : { label: applyAffine(m, room.label) };
    const origin =
      room.patternOrigin === undefined ? {} : { patternOrigin: applyAffine(m, room.patternOrigin) };
    return { ...room, seed: applyAffine(m, room.seed), ...label, ...origin };
  },
};
