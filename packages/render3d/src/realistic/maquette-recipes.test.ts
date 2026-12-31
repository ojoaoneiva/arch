import type { ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid, SolidMaterial } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { maquetteSurface, type MaquetteSurface } from "./maquette-recipes.ts";
import { heightField, pearlHeight, TEXTURE_SIZE } from "./surface-pixels.ts";

const solid = (material: SolidMaterial, size = { x: 4000, y: 200, z0: 0, z1: 500 }): Solid => ({
  source: "e" as ElementId,
  material,
  mesh: box({ x: 0, y: 0 }, size),
});
const nameOf = (made: Solid) => maquetteSurface(made)?.name;

describe("what a paper maquette is made of (M10.16)", () => {
  it("cuts each solid from its own material, whatever it is painted with", () => {
    expect(nameOf(solid("wall"))).toBe("card");
    expect(nameOf({ ...solid("wall"), color: [1, 0, 0] })).toBe("card");
    expect(nameOf(solid("frame"))).toBe("balsa");
    expect(nameOf(solid("terrain"))).toBe("foam");
    expect(maquetteSurface(solid("glass"))).toBeUndefined();
  });

  it("flutes the bands between windows, not the columns", () => {
    expect(nameOf(solid("structure"))).toBe("ribbed");
    expect(nameOf(solid("structure", { x: 200, y: 200, z0: 0, z1: 3000 }))).toBe("card");
  });

  it("presses pearls that join without a seam at the texture's edge", () => {
    for (const y of [0.1, 0.45, 0.9])
      expect(pearlHeight(0, y, 10, 1)).toBeCloseTo(pearlHeight(1, y, 10, 1), 6);
    const foam = maquetteSurface(solid("terrain"));
    const field = heightField((foam as MaquetteSurface).recipe);
    expect(field.length).toBe(TEXTURE_SIZE ** 2);
    expect(Math.min(...field)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...field)).toBeLessThanOrEqual(1);
  });
});
