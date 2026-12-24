import { describe, expect, it } from "vitest";
import { cutPlaneOf, cutRange, keeps, middleCut } from "./cut-plane.ts";

const bounds = { min: { x: 0, y: 0, z: 0 }, max: { x: 17000, y: 11000, z: 3000 } };

describe("cut plane (M5C.6)", () => {
  it("runs across the model's bounds and starts in the middle", () => {
    expect(cutRange("longitudinal", bounds)).toEqual({ min: 0, max: 11000 });
    expect(cutRange("transversal", bounds)).toEqual({ min: 0, max: 17000 });
    expect(middleCut("horizontal", bounds)).toEqual({ direction: "horizontal", position: 1500 });
  });

  it("keeps the north side, the east side, or what is below", () => {
    const north = cutPlaneOf({ direction: "longitudinal", position: 5000 });
    expect(keeps(north, { x: 0, y: 6000, z: 0 })).toBe(true);
    expect(keeps(north, { x: 0, y: 4000, z: 0 })).toBe(false);
    const east = cutPlaneOf({ direction: "transversal", position: 5000 });
    expect(keeps(east, { x: 6000, y: 0, z: 0 })).toBe(true);
    const below = cutPlaneOf({ direction: "horizontal", position: 1200 });
    expect(keeps(below, { x: 0, y: 0, z: 1000 })).toBe(true);
    expect(keeps(below, { x: 0, y: 0, z: 1300 })).toBe(false);
  });
});
