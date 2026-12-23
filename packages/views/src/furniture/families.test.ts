import { describe, expect, it } from "vitest";
import { area, extrude } from "@grafita/geometry";
import { id } from "../bim/house.fixture.ts";
import { defaultParams, furnitureFamily, resolveParams } from "./families.ts";
import { furnitureParts, seenFromAbove } from "./furniture-plan.ts";

describe("landscape families", () => {
  it.each([
    ["tree", { diameter: 4000, height: 6000 }],
    ["palm", { diameter: 3000, height: 5000 }],
    ["shrub", { diameter: 1200, height: 1000 }],
    ["planter", { width: 600, depth: 600, height: 500 }],
  ])("draws %s with positive parts and the requested defaults", (name, defaults) => {
    const family = furnitureFamily(name);
    expect(family).toBeDefined();
    if (family === undefined) throw new Error(`Missing family ${name}`);
    expect(family.group).toBe("landscape");
    expect(defaultParams(family)).toEqual(defaults);
    for (const value of [0, Infinity, 1e9]) {
      const params = resolveParams(
        family,
        Object.fromEntries(Object.keys(defaults).map((key) => [key, value])),
      );
      const parts = family.parts(params);
      expect(parts.length).toBeGreaterThan(0);
      for (const part of parts) {
        expect(part.z1).toBeGreaterThan(part.z0);
        expect(Math.abs(area(part.ring))).toBeGreaterThan(0);
        expect(extrude(part.ring, part.z0, part.z1).indices.length).toBeGreaterThan(0);
      }
      const plan = seenFromAbove(id(1), parts);
      expect(plan.some((primitive) => primitive.kind === "fill")).toBe(true);
      expect(plan.some((primitive) => primitive.kind === "line")).toBe(true);
    }
  });

  it.each(["tree", "palm", "shrub"])("changes the plan extent of %s with its diameter", (name) => {
    const family = furnitureFamily(name);
    if (family === undefined) throw new Error(`Missing family ${name}`);
    const extent = (diameter: number): number => {
      const parts = family.parts(resolveParams(family, { diameter }));
      const plan = seenFromAbove(id(1), parts);
      const points = plan.flatMap((p) => (p.kind === "fill" ? p.ring : []));
      return Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x));
    };
    expect(extent(2000)).toBeGreaterThan(extent(1000));
  });

  it("preserves the palm plan at different sizes and placements", () => {
    for (const diameter of [200, 501, 1000, 3000, 12345, 20000]) {
      for (const rotation of [0, 0.37, Math.PI / 4]) {
        const parts = furnitureParts({
          family: "palm",
          params: { diameter },
          position: { x: 1234, y: -5678 },
          rotation,
          mirrored: true,
          elevation: 0,
        });
        const plan = seenFromAbove(id(1), parts);
        expect(plan.filter((p) => p.kind === "line").length).toBeGreaterThan(24);
      }
    }
  });
});
