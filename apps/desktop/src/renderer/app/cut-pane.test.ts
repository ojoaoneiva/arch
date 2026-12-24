import { describe, expect, it } from "vitest";
import { INITIAL_VIEW3D } from "../editor/bim/view3d-options.ts";
import { cutToggle, sectionLine } from "./cut-pane.tsx";

const bounds = { min: { x: 0, y: 0, z: 0 }, max: { x: 10000, y: 6000, z: 3000 } };

describe("cut plane in the 3D pane (M5C.6)", () => {
  it("shows a plane across the middle, and takes it away", () => {
    const cut = cutToggle(INITIAL_VIEW3D, bounds);
    expect(cut).toEqual({ direction: "longitudinal", position: 3000 });
    expect(cutToggle({ ...INITIAL_VIEW3D, cut }, bounds)).toBeUndefined();
    expect(cutToggle(INITIAL_VIEW3D, undefined)).toBeUndefined();
  });

  it("saves a vertical cut as a section looking at what the plane keeps", () => {
    // A section looks to the left of a -> b: +x looks north (+y), -y looks east (+x).
    const along = sectionLine({ direction: "longitudinal", position: 3000 }, bounds);
    expect(along?.a.y).toBe(3000);
    expect((along?.b.x ?? 0) > (along?.a.x ?? 0)).toBe(true);
    const across = sectionLine({ direction: "transversal", position: 4000 }, bounds);
    expect(across?.a.x).toBe(4000);
    expect((across?.b.y ?? 0) < (across?.a.y ?? 0)).toBe(true);
    expect(sectionLine({ direction: "horizontal", position: 1200 }, bounds)).toBeUndefined();
  });
});
