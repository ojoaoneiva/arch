/**
 * The room (M2.5, doc 04): a name and a point inside it. Its boundary is not stored: geometry
 * finds the region enclosed by walls around the point, so the room follows the walls.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "../elements/plan-geometry.ts";

export const ROOM = "room";
export const ROOM_NAME_MAX = 100;

export interface RoomProps {
  readonly seed: Vec2;
  readonly name: string;
  readonly number: string;
}

const plainText = (max: number) =>
  z
    .string()
    .max(max)
    .refine((s) => !Array.from(s).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127));

export const roomSchema = z.object({
  seed: pointSchema,
  name: plainText(ROOM_NAME_MAX).pipe(z.string().min(1)),
  number: plainText(20),
});

export const roomDefinition: ElementDefinition = {
  kind: ROOM,
  schema: roomSchema,
  transform: (props, m) => {
    const room = props as unknown as RoomProps;
    return { ...room, seed: applyAffine(m, room.seed) };
  },
};
