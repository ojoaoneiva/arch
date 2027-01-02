import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { deviceSchema } from "./device.ts";
import {
  candelas,
  kelvinColor,
  LIGHT_LIMITS,
  lightColor,
  patchedLight,
  type Light,
} from "./light.ts";

const spot: Light = {
  shape: "spot",
  beam: 36,
  softness: 0.4,
  lumens: 500,
  kelvin: 2700,
  tilt: 0,
  range: 8000,
  switch: "auto",
  shadow: true,
};
const device = {
  system: "lighting",
  symbol: "spot-round",
  position: { x: 0, y: 0 },
  rotation: 0,
  height: 2600,
  circuit: "",
  note: "",
};

describe("a luminaire's light (M11.6)", () => {
  it("turns lumens and beam angle into candelas", () => {
    expect(candelas(spot)).toBeCloseTo(1626, 0);
    expect(candelas({ ...spot, beam: 12 })).toBeCloseTo(14_526, -1);
    expect(candelas({ ...spot, shape: "point" })).toBeCloseTo(39.8, 1);
  });

  it("is stronger the narrower the beam, always (property)", async () => {
    const beam = fc.double({ ...LIGHT_LIMITS.beam, noNaN: true });
    await fc.assert(
      fc.property(beam, beam, (a, b) => {
        const [narrow, wide] = [Math.min(a, b), Math.max(a, b)];
        expect(candelas({ ...spot, beam: narrow })).toBeGreaterThanOrEqual(
          candelas({ ...spot, beam: wide }),
        );
      }),
    );
  });

  it("goes from orange to blue with the temperature, unless a colour is given", () => {
    const [, warmGreen, warmBlue] = kelvinColor(2700);
    expect(warmBlue).toBeLessThan(warmGreen);
    expect(kelvinColor(9000)[0]).toBeLessThan(1);
    for (const v of kelvinColor(6500)) expect(v).toBeGreaterThan(0.95);
    expect(lightColor({ ...spot, color: "#ff0080" })).toEqual([1, 0, 128 / 255]);
  });

  it("keeps only the changes over the symbol's light", () => {
    expect(patchedLight(spot, undefined)).toBe(spot);
    expect(patchedLight(spot, { beam: 12, color: undefined })).toEqual({ ...spot, beam: 12 });
  });

  it("opens a device from before, and refuses a light out of range", () => {
    expect(deviceSchema.safeParse(device).success).toBe(true);
    expect(deviceSchema.safeParse({ ...device, light: { beam: 12 } }).success).toBe(true);
    for (const light of [{ beam: 200 }, { lumens: -1 }, { color: "red" }, { switch: "maybe" }])
      expect(deviceSchema.safeParse({ ...device, light }).success).toBe(false);
  });
});
