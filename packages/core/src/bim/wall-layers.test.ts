import { describe, expect, it } from "vitest";
import { coreLayer, type WallLayer } from "../model/standard-types.ts";
import { wallDefinition, wallLayers, wallSchema, type WallProps } from "./wall.ts";

const layers: WallLayer[] = [
  { material: "plaster", thickness: 20, name: "Reboco externo", fill: "dots" },
  { material: "masonry", thickness: 140, role: "core", fill: "solid" },
  { material: "insulation", thickness: 50, role: "insulation", fill: "hatch" },
];
const wall: WallProps = {
  start: { x: 0, y: 0 },
  end: { x: 4000, y: 0 },
  typeId: "00000000-0000-4000-8000-000000000001" as WallProps["typeId"],
  height: 2800,
  baseOffset: 0,
  alignment: "left",
  layers,
};

describe("a wall's own layers (M5B.17)", () => {
  it("validates them, with role, name and fill", () => {
    expect(wallSchema.safeParse(wall).success).toBe(true);
    const bad = { ...wall, layers: [{ material: "masonry", thickness: 100, fill: "x" }] };
    expect(wallSchema.safeParse(bad).success).toBe(false);
    expect(wallSchema.safeParse({ ...wall, layers: [] }).success).toBe(false);
  });

  it("uses them over the type's and finds the core", () => {
    const type = { layers: [{ material: "generic" as const, thickness: 100 }] };
    expect(wallLayers(wall, type)).toBe(layers);
    expect(wallLayers({ ...wall, layers: undefined }, type)).toBe(type.layers);
    expect(coreLayer(layers)).toBe(1);
    expect(
      coreLayer([
        { material: "plaster", thickness: 10 },
        { material: "wood", thickness: 30 },
      ]),
    ).toBe(1);
  });

  it("turns them over in a mirror, as the faces swap", () => {
    const mirror = { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 };
    const out = wallDefinition.transform?.(wall as never, mirror) as unknown as WallProps;
    expect(out.layers?.map((l) => l.material)).toEqual(["insulation", "masonry", "plaster"]);
  });
});
