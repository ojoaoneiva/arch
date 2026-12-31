import type { LevelId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { explodedLinks } from "./exploded-links.ts";
import type { Solid, SolidMaterial } from "./solid.ts";

const box = (level: string, z: number, size: number, material: SolidMaterial = "wall"): Solid => ({
  source: "e" as never,
  level: level as LevelId,
  material,
  mesh: {
    positions: [z, z + 3000].flatMap((h) => [0, 0, h, size, 0, h, size, size, h, 0, size, h]),
    indices: [],
  },
});

describe("lines between exploded levels (M10.28)", () => {
  it("joins the corners of each level to the top of the one below", () => {
    const links = explodedLinks([box("b", 9000, 4000), box("a", 0, 5000), box("c", 18000, 4000)]);
    expect(links).toHaveLength(8);
    expect(links[1]).toEqual([
      { x: 4000, y: 0, z: 3000 },
      { x: 4000, y: 0, z: 9000 },
    ]);
  });

  it("draws none while the levels touch, and ignores the lot", () => {
    expect(explodedLinks([box("a", 0, 5000), box("b", 3000, 5000)])).toEqual([]);
    expect(explodedLinks([box("a", 0, 5000), box("b", 9000, 90000, "terrain")])).toEqual([]);
  });
});
