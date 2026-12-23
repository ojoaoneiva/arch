/**
 * The room separator (M5B.9): a line with no thickness that splits one enclosed space into two
 * rooms where no wall stands (a kitchen open to the living room). Only room regions see it; the
 * plan hides it unless the interface asks to show separators, and sheets never draw it.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "../elements/plan-geometry.ts";

export const ROOM_SEPARATOR = "room-separator";

export interface RoomSeparatorProps {
  readonly start: Vec2;
  readonly end: Vec2;
}

export const roomSeparatorSchema = z.object({ start: pointSchema, end: pointSchema });

export const roomSeparatorDefinition: ElementDefinition = {
  kind: ROOM_SEPARATOR,
  schema: roomSeparatorSchema,
  transform: (props, m) => {
    const line = props as unknown as RoomSeparatorProps;
    return { start: applyAffine(m, line.start), end: applyAffine(m, line.end) };
  },
};
