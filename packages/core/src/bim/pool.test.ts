import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import {
  POOL_DEFAULTS,
  poolDefinition,
  poolSchema,
  WATER_LIMITS,
  WATER_LOOKS,
  waterOf,
  waterSchema,
} from "./pool.ts";
import { vec2 } from "../vector.ts";

const boundary = [vec2(0, 0), vec2(8000, 0), vec2(8000, 4000), vec2(0, 4000)];

describe("pool", () => {
  it("accepts the defaults and refuses a flat outline or wild numbers", () => {
    expect(poolSchema.safeParse({ ...POOL_DEFAULTS, boundary }).success).toBe(true);
    const flat = [vec2(0, 0), vec2(1, 0), vec2(2, 0)];
    expect(poolSchema.safeParse({ ...POOL_DEFAULTS, boundary: flat }).success).toBe(false);
    expect(poolSchema.safeParse({ ...POOL_DEFAULTS, boundary, depth: 0 }).success).toBe(false);
    expect(waterSchema.safeParse({ color: "url(x)" }).success).toBe(false);
  });

  it("moves its outline", () => {
    const moved = poolDefinition.transform?.(
      { ...POOL_DEFAULTS, boundary },
      { a: 1, b: 0, c: 0, d: 1, e: 100, f: -50 },
    );
    expect((moved?.["boundary"] as typeof boundary)[0]).toMatchObject({ x: 100, y: -50 });
  });

  it("lays what was changed over the preset", () => {
    expect(waterOf()).toEqual(WATER_LOOKS.blue);
    expect(waterOf({ preset: "mirror", turbulence: 0.5, color: undefined })).toEqual({
      ...WATER_LOOKS.mirror,
      turbulence: 0.5,
    });
  });

  it("keeps every preset and any valid patch within the limits (property)", async () => {
    for (const look of Object.values(WATER_LOOKS))
      expect(waterSchema.safeParse(look).success).toBe(true);
    await fc.assert(
      fc.property(
        fc.constantFrom(...(Object.keys(WATER_LIMITS) as (keyof typeof WATER_LIMITS)[])),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (key, t) => {
          const { min, max } = WATER_LIMITS[key];
          const value = min + (max - min) * t;
          expect(waterSchema.safeParse(waterOf({ [key]: value })).success).toBe(true);
        },
      ),
    );
  });
});
