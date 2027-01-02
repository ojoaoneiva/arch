/**
 * A pool or reflecting pool (M11.12, ADR-082): the inner outline drawn in plan, how deep it is,
 * where the water stands and what the water looks like. The basin's shell, the coping around it
 * and the hole in the ground are derived in `views`. `offset` is the rim's height above the level.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { mapPoints, pointSchema } from "../elements/plan-geometry.ts";
import { materialIdSchema } from "./paint.ts";
import { signedArea2 } from "./surfaces.ts";

export const POOL = "pool";
export const POOL_MAX_POINTS = 500;

export const WATER_PRESETS = ["blue", "turquoise", "mirror", "lake"] as const;
export type WaterPreset = (typeof WATER_PRESETS)[number];

/** What the water looks like. */
export interface Water {
  /** The water's own colour ("#rrggbb"): what the bottom fades into as it gets deeper. */
  readonly color: string;
  /** How far one sees through it, in millimetres. */
  readonly clarity: number;
  /** 0 still, 1 choppy. */
  readonly turbulence: number;
  /** The length of a ripple, in millimetres. */
  readonly waveSize: number;
  /** How fast the ripples travel: 1 is natural, 0 frozen. */
  readonly speed: number;
  /** How much of what is around it mirrors, 0 to 1. */
  readonly reflection: number;
  /** The web of light on the bottom, 0 to 1. */
  readonly caustics: number;
}

/** What differs from the preset; no preset is the blue pool. */
export type WaterPatch = { readonly [K in keyof Water]?: Water[K] | undefined } & {
  readonly preset?: WaterPreset | undefined;
};

export const WATER_LOOKS: Readonly<Record<WaterPreset, Water>> = {
  blue: {
    color: "#2f8fc0",
    clarity: 4000,
    turbulence: 0.3,
    waveSize: 900,
    speed: 1,
    reflection: 0.7,
    caustics: 0.6,
  },
  turquoise: {
    color: "#2fb5b0",
    clarity: 5000,
    turbulence: 0.25,
    waveSize: 800,
    speed: 0.8,
    reflection: 0.7,
    caustics: 0.7,
  },
  mirror: {
    color: "#10181b",
    clarity: 500,
    turbulence: 0.06,
    waveSize: 1400,
    speed: 0.4,
    reflection: 1,
    caustics: 0,
  },
  lake: {
    color: "#3c4f38",
    clarity: 900,
    turbulence: 0.35,
    waveSize: 1800,
    speed: 0.7,
    reflection: 0.85,
    caustics: 0.1,
  },
};

export const WATER_LIMITS = {
  clarity: { min: 100, max: 30_000 },
  turbulence: { min: 0, max: 1 },
  waveSize: { min: 100, max: 10_000 },
  speed: { min: 0, max: 3 },
  reflection: { min: 0, max: 1 },
  caustics: { min: 0, max: 1 },
} as const;

/** The look a patch describes over its preset. */
export const waterOf = ({ preset, ...patch }: WaterPatch = {}): Water => {
  const set = Object.entries(patch).filter(([, value]) => value !== undefined);
  return { ...WATER_LOOKS[preset ?? "blue"], ...(Object.fromEntries(set) as Partial<Water>) };
};

export interface PoolProps {
  /** The basin's inner face. */
  readonly boundary: readonly Vec2[];
  /** From the rim down to the bottom. */
  readonly depth: number;
  readonly offset: number;
  /** The water's surface, below the rim. */
  readonly waterLevel: number;
  /** Width of the coping around the basin; 0 has none. */
  readonly coping: number;
  readonly copingMaterial?: string | undefined;
  readonly lining?: string | undefined;
  readonly water?: WaterPatch | undefined;
}

export const POOL_DEFAULTS: Omit<PoolProps, "boundary"> = {
  depth: 1400,
  offset: 0,
  waterLevel: 100,
  coping: 300,
};

/** The basin's walls and bottom. */
export const POOL_SHELL = 150;

const within = ({ min, max }: { readonly min: number; readonly max: number }) =>
  z.number().min(min).max(max).optional();

export const waterSchema = z.object({
  preset: z.enum(WATER_PRESETS).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  clarity: within(WATER_LIMITS.clarity),
  turbulence: within(WATER_LIMITS.turbulence),
  waveSize: within(WATER_LIMITS.waveSize),
  speed: within(WATER_LIMITS.speed),
  reflection: within(WATER_LIMITS.reflection),
  caustics: within(WATER_LIMITS.caustics),
});

export const poolSchema = z.object({
  boundary: z
    .array(pointSchema)
    .min(3)
    .max(POOL_MAX_POINTS)
    .refine((points) => Math.abs(signedArea2(points)) > 1, { error: "degenerate boundary" }),
  depth: z.number().min(50).max(20_000),
  offset: z.number().min(-100_000).max(100_000),
  waterLevel: z.number().min(0).max(20_000),
  coping: z.number().min(0).max(3_000),
  copingMaterial: materialIdSchema.optional(),
  lining: materialIdSchema.optional(),
  water: waterSchema.optional(),
});

export const poolDefinition: ElementDefinition = {
  kind: POOL,
  heightProp: "offset",
  schema: poolSchema,
  transform: (props, m) => {
    const pool = props as unknown as PoolProps;
    return { ...pool, boundary: mapPoints(pool.boundary, m) };
  },
};
