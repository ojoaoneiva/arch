/**
 * The light a luminaire gives (M11.6, ADR-081), as its packaging says it: lumens, beam angle and
 * colour temperature. A device keeps only what differs from its symbol's own light, so files
 * from before have none and better defaults reach them.
 */
import { z } from "zod";

/** Spot: a cone. Point: every way. Line: a strip, spread along the device's length. */
export const LIGHT_SHAPES = ["spot", "point", "line"] as const;
export type LightShape = (typeof LIGHT_SHAPES)[number];
/** "auto" comes on as the day ends. */
export const LIGHT_SWITCHES = ["auto", "on", "off"] as const;
export type LightSwitch = (typeof LIGHT_SWITCHES)[number];

export interface Light {
  readonly shape: LightShape;
  /** The whole angle of the cone, in degrees. */
  readonly beam: number;
  /** 0 a hard edge, 1 fading from the middle. */
  readonly softness: number;
  /** All the light it gives; a line's, per metre. */
  readonly lumens: number;
  readonly kelvin: number;
  /** A colour instead of the temperature ("#rrggbb"). */
  readonly color?: string | undefined;
  /** Degrees from straight down: 90 is level, 180 straight up. It leans towards `rotation`. */
  readonly tilt: number;
  /** How far it reaches, in millimetres. */
  readonly range: number;
  readonly switch: LightSwitch;
  readonly shadow: boolean;
}

export const LIGHT_LIMITS = {
  beam: { min: 5, max: 120 },
  softness: { min: 0, max: 1 },
  lumens: { min: 0, max: 100_000 },
  kelvin: { min: 1800, max: 10_000 },
  tilt: { min: 0, max: 180 },
  range: { min: 100, max: 100_000 },
} as const;

const within = ({ min, max }: { readonly min: number; readonly max: number }) =>
  z.number().min(min).max(max).optional();

export const lightSchema = z.object({
  shape: z.enum(LIGHT_SHAPES).optional(),
  beam: within(LIGHT_LIMITS.beam),
  softness: within(LIGHT_LIMITS.softness),
  lumens: within(LIGHT_LIMITS.lumens),
  kelvin: within(LIGHT_LIMITS.kelvin),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  tilt: within(LIGHT_LIMITS.tilt),
  range: within(LIGHT_LIMITS.range),
  switch: z.enum(LIGHT_SWITCHES).optional(),
  shadow: z.boolean().optional(),
});

/** What a device keeps of its light. */
export type LightPatch = { readonly [K in keyof Light]?: Light[K] | undefined };

/** The light with a device's own changes over it. */
export const patchedLight = (base: Light, patch: LightPatch | undefined): Light => {
  if (patch === undefined) return base;
  const set = Object.entries(patch).filter(([, value]) => value !== undefined);
  return { ...base, ...(Object.fromEntries(set) as Partial<Light>) };
};

/**
 * Candelas (the strength in one direction) from lumens (all the light): a cone of angle θ covers
 * 2π(1 − cos(θ/2)) of the sphere's 4π, so the same lamp is stronger the narrower its beam.
 */
export const candelas = ({ shape, lumens, beam }: Light): number => {
  if (shape === "point") return lumens / (4 * Math.PI);
  const half = (beam * Math.PI) / 360;
  return lumens / (2 * Math.PI * (1 - Math.cos(half)));
};

const channel = (v: number): number => Math.min(1, Math.max(0, v / 255));

const blueOf = (t: number): number => {
  if (t >= 66) return 255;
  return t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
};

/** sRGB (0 to 1) of a glowing body at `kelvin` (Tanner Helland's fit of the CIE data). */
export const kelvinColor = (kelvin: number): readonly [number, number, number] => {
  const t = kelvin / 100;
  const red = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const green = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755;
  return [channel(red), channel(green), channel(blueOf(t))];
};

/** The light's colour, sRGB 0 to 1. */
export const lightColor = ({ color, kelvin }: Light): readonly [number, number, number] => {
  if (color === undefined) return kelvinColor(kelvin);
  const n = Number.parseInt(color.slice(1), 16);
  return [channel(n >> 16), channel((n >> 8) & 255), channel(n & 255)];
};
