/**
 * Stairs and ramps (M5.2). A stair starts at `start` (middle of its first step) and climbs
 * along `rotation`; straight, L (a square landing and a quarter turn) or U (a landing across
 * both flights and a half turn), to the `turn` side. A ramp runs from `start` to `end` along
 * its centre line and climbs `rise`. Treads, landings and solids are derived (views package).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "../elements/plan-geometry.ts";
import { placedTransform } from "./structure.ts";

export const STAIR = "stair";
export const RAMP = "ramp";
export const STAIR_SHAPES = ["straight", "l", "u"] as const;
export type StairShape = (typeof STAIR_SHAPES)[number];
export const TURNS = ["left", "right"] as const;
export type Turn = (typeof TURNS)[number];
export const STAIR_MAX_RISERS = 60;

export interface StairProps {
  readonly start: Vec2;
  readonly rotation: number;
  readonly shape: StairShape;
  readonly turn: Turn;
  readonly width: number;
  readonly risers: number;
  readonly riserHeight: number;
  /** Depth of each tread (piso). */
  readonly tread: number;
  /** Risers before the landing (L and U); half of them when absent. */
  readonly firstFlight?: number | undefined;
}

export interface RampProps {
  readonly start: Vec2;
  readonly end: Vec2;
  readonly width: number;
  readonly rise: number;
}

export const stairSchema = z
  .object({
    start: pointSchema,
    rotation: angleSchema,
    shape: z.enum(STAIR_SHAPES),
    turn: z.enum(TURNS),
    width: lengthSchema,
    risers: z.number().int().min(2).max(STAIR_MAX_RISERS),
    riserHeight: z.number().positive().max(1000),
    tread: z.number().positive().max(2000),
    firstFlight: z.number().int().min(1).max(STAIR_MAX_RISERS).optional(),
  })
  .refine((s) => s.firstFlight === undefined || s.firstFlight < s.risers);

export const rampSchema = z.object({
  start: pointSchema,
  end: pointSchema,
  width: lengthSchema,
  rise: z.number().min(-100_000).max(100_000),
});

export const stairDefinition: ElementDefinition = {
  kind: STAIR,
  schema: stairSchema,
  transform: (props, m) => {
    const stair = props as unknown as StairProps;
    const moved = placedTransform({ ...stair, position: stair.start }, m);
    const mirrored = m.a * m.d - m.b * m.c < 0;
    const turn: Turn = mirrored === (stair.turn === "left") ? "right" : "left";
    const { position, ...rest } = moved;
    return { ...rest, start: position, turn };
  },
};

export const rampDefinition: ElementDefinition = {
  kind: RAMP,
  schema: rampSchema,
  transform: (props, m) => {
    const ramp = props as unknown as RampProps;
    return { ...ramp, start: applyAffine(m, ramp.start), end: applyAffine(m, ramp.end) };
  },
};
