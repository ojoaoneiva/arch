/**
 * The railing (guarda-corpo, M5B.21): a straight run from `start` to `end`, `height` tall from
 * `baseOffset`, glass panels or vertical bars under a handrail. Drawn after a stair, a ramp or
 * the edge of a balcony.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { pointSchema } from "../elements/plan-geometry.ts";

export const RAILING = "railing";
export const RAILING_INFILLS = ["glass", "bars"] as const;
export type RailingInfill = (typeof RAILING_INFILLS)[number];

export interface RailingProps {
  readonly start: Vec2;
  readonly end: Vec2;
  /** Top of the handrail above the base, in millimetres (1100 by default; VERIFICAR the norm). */
  readonly height: number;
  readonly baseOffset: number;
  readonly infill: RailingInfill;
}

export const DEFAULT_RAILING: Omit<RailingProps, "start" | "end"> = {
  height: 1100,
  baseOffset: 0,
  infill: "glass",
};

export const railingSchema = z.object({
  start: pointSchema,
  end: pointSchema,
  height: z.number().positive().max(10_000),
  baseOffset: z.number().min(-100_000).max(100_000),
  infill: z.enum(RAILING_INFILLS),
});

export const railingDefinition: ElementDefinition = {
  kind: RAILING,
  heightProp: "baseOffset",
  schema: railingSchema,
  transform: (props, m) => {
    const railing = props as unknown as RailingProps;
    return { ...railing, start: applyAffine(m, railing.start), end: applyAffine(m, railing.end) };
  },
};
