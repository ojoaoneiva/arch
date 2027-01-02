import { describe, expect, it } from "vitest";
import { cutEdited, cutToggle } from "../editor/scene-state.ts";
import { sectionLine } from "./scene-properties.tsx";

const bounds = { min: { x: 0, y: 0, z: 0 }, max: { x: 10000, y: 6000, z: 3000 } };

describe("cut plane in the 3D view's properties (M5C.6, M11.3)", () => {
  it("shows a plane across the middle, and takes it away", () => {
    const cut = cutToggle(undefined, bounds);
    expect(cut).toEqual({ direction: "longitudinal", position: 3000 });
    expect(cutToggle(cut, bounds)).toBeUndefined();
    expect(cutToggle(undefined, undefined)).toBeUndefined();
  });

  it("stays in the model, and goes to the middle when turned", () => {
    const cut = { direction: "longitudinal", position: 3000, flipped: true } as const;
    expect(cutEdited(cut, { position: 99_000 }, bounds).position).toBeLessThanOrEqual(6000);
    expect(cutEdited(cut, { direction: "transversal" }, bounds)).toEqual({
      direction: "transversal",
      position: 5000,
      flipped: true,
    });
  });

  it("saves a vertical cut as a section looking at what the plane keeps", () => {
    // A section looks to the left of a -> b: +x looks north (+y), -y looks east (+x).
    const along = sectionLine({ direction: "longitudinal", position: 3000 }, bounds);
    expect(along).toEqual({ a: { x: -1000, y: 3000 }, b: { x: 11000, y: 3000 } });
    const across = sectionLine({ direction: "transversal", position: 4000 }, bounds);
    expect(across).toEqual({ a: { x: 4000, y: 7000 }, b: { x: 4000, y: -1000 } });
    const other = sectionLine({ direction: "longitudinal", position: 3000, flipped: true }, bounds);
    expect(other).toEqual({ a: along?.b, b: along?.a });
    expect(sectionLine({ direction: "horizontal", position: 1200 }, bounds)).toBeUndefined();
  });
});
