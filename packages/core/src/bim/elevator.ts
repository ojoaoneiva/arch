/**
 * Elevator (M5C.9): a shaft placed by its centre and a rotation, with the car inside and the
 * landing door on its front face (the face towards the local -y). Plan and 3D are derived
 * (views package). Doc 07 sizes: an 8-person car is about 1.10 × 1.40 m in a shaft of about
 * 1.60 × 1.65 m with a 0.80 m door (VERIFICAR against the maker's catalogue and NBR NM 207).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "../elements/plan-geometry.ts";
import { placedTransform } from "./structure.ts";

export const ELEVATOR = "elevator";

export interface ElevatorProps {
  readonly position: Vec2;
  readonly rotation: number;
  /** Inside the shaft, along its x axis. */
  readonly width: number;
  /** Inside the shaft, along its y axis (front to back). */
  readonly depth: number;
  /** The shaft walls. */
  readonly wall: number;
  readonly doorWidth: number;
  readonly doorHeight: number;
  /** The shaft's height on this level (usually the floor-to-floor height). */
  readonly height: number;
  /**
   * False when ordinary walls enclose the shaft (they join the building's walls without a seam,
   * M5C.12): then only the car and the landing door are drawn. True when absent.
   */
  readonly ownWalls?: boolean | undefined;
}

export const DEFAULT_ELEVATOR: Omit<ElevatorProps, "position"> = {
  rotation: 0,
  width: 1600,
  depth: 1650,
  wall: 150,
  doorWidth: 800,
  doorHeight: 2100,
  height: 3000,
};

export const elevatorSchema = z
  .object({
    position: pointSchema,
    rotation: angleSchema,
    width: lengthSchema,
    depth: lengthSchema,
    wall: lengthSchema,
    doorWidth: lengthSchema,
    doorHeight: lengthSchema,
    height: lengthSchema,
    ownWalls: z.boolean().optional(),
  })
  .refine((p) => p.doorWidth < p.width, { error: "the door must fit the shaft" })
  .refine((p) => p.doorHeight <= p.height, { error: "the door must fit the shaft" });

export const elevatorDefinition: ElementDefinition = {
  kind: ELEVATOR,
  schema: elevatorSchema,
  transform: (props, m) =>
    placedTransform(props as unknown as ElevatorProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
