/**
 * Electrical points and luminaires (M3.8): a symbol from the technical library (views package)
 * placed in plan, with what the drawing prints next to it (circuit, height). Outlets and switches
 * are placed on a wall face and `rotation` points into the room, so the symbol's base touches the
 * wall; luminaires sit on the ceiling. `length` is for linear ones: track, LED strip, profile.
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine, type Affine2 } from "../transform2.ts";
import { vec2, type Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "../elements/plan-geometry.ts";
import { lightSchema, type LightPatch } from "./light.ts";
import { plainText } from "../views/view-schemas.ts";

export const DEVICE = "device";
/** "finish": the finish tags of an interior plan (M5B.16), whose code is in `circuit`. */
export const DEVICE_SYSTEMS = ["electrical", "lighting", "finish"] as const;
export type DeviceSystem = (typeof DEVICE_SYSTEMS)[number];
export const VOLTAGES = [127, 220] as const;

export interface DeviceProps {
  readonly system: DeviceSystem;
  /** Symbol id in the technical library ("outlet-low", "spot-square"). */
  readonly symbol: string;
  readonly position: Vec2;
  readonly rotation: number;
  /** Mounting height above the finished floor, in millimetres. */
  readonly height: number;
  readonly circuit: string;
  readonly voltage?: (typeof VOLTAGES)[number] | undefined;
  readonly length?: number | undefined;
  /** Specification printed in the callout ("Spot GU10 7 W 2700 K"). */
  readonly note: string;
  /** What this luminaire changes of its symbol's light (M11.6). */
  readonly light?: LightPatch | undefined;
}

export const deviceSchema = z.object({
  system: z.enum(DEVICE_SYSTEMS),
  symbol: z.string().regex(/^[a-z][a-z0-9-]{0,63}$/),
  position: pointSchema,
  rotation: angleSchema,
  // Below the floor too: a pool's lights (M11.6).
  height: z.number().min(-100_000).max(100_000),
  circuit: plainText(10),
  voltage: z.union([z.literal(127), z.literal(220)]).optional(),
  length: lengthSchema.optional(),
  note: plainText(200),
  light: lightSchema.optional(),
});

const transformDevice = (p: DeviceProps, m: Affine2): DeviceProps => {
  const axis = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const image = vec2(m.a * axis.x + m.c * axis.y, m.b * axis.x + m.d * axis.y);
  return { ...p, position: applyAffine(m, p.position), rotation: Math.atan2(image.y, image.x) };
};

export const deviceDefinition: ElementDefinition = {
  kind: DEVICE,
  heightProp: "height",
  schema: deviceSchema,
  transform: (props, m) =>
    transformDevice(props as unknown as DeviceProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
