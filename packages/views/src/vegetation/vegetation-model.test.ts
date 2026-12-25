import {
  DEFAULT_VEGETATION,
  VEGETATION,
  vec2,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type VegetationSpecies,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { canopyRing, ellipsoid, vegetationPlan, VEGETATION_SOLIDS } from "./vegetation-model.ts";
import { luminairePlacements, vegetationPlacements } from "./vegetation-placements.ts";

const tree = (species: VegetationSpecies = "oak", id = "t"): Element => ({
  id: id as ElementId,
  kind: VEGETATION,
  levelId: "site" as LevelId,
  props: { ...DEFAULT_VEGETATION, species, position: vec2(1000, 2000), baseOffset: 300 },
});

const model = (elements: readonly Element[]): Model =>
  ({
    levels: new Map([
      ["site", { id: "site", name: "Site", elevation: 0 }],
      ["one", { id: "one", name: "One", elevation: 3000 }],
      ["two", { id: "two", name: "Two", elevation: 6000, repeats: "one" }],
    ]),
    elements: new Map(elements.map((e) => [e.id, e])),
  }) as unknown as Model;

const zs = (positions: readonly number[]) => positions.filter((_, i) => i % 3 === 2);

describe("vegetation in plan (M5C.17)", () => {
  it("draws the canopy as a closed wavy outline within its diameter", () => {
    const props = tree().props as typeof DEFAULT_VEGETATION & {
      position: { x: number; y: number };
    };
    const ring = canopyRing({ ...props });
    expect(ring).toHaveLength(54);
    for (const p of ring) {
      const r = Math.hypot(p.x - 1000, p.y - 2000);
      expect(r).toBeLessThanOrEqual(DEFAULT_VEGETATION.canopy / 2 + 1);
      expect(r).toBeGreaterThan(DEFAULT_VEGETATION.canopy * 0.4);
    }
  });

  it("gives a tree a trunk and strokes, and a bush only its canopy", () => {
    const oak = vegetationPlan.draw(tree(), undefined as never);
    expect(oak.filter((p) => p.kind === "arc")).toHaveLength(1);
    expect(oak.filter((p) => p.kind === "line")).toHaveLength(54 + 6);
    const bush = vegetationPlan.draw(tree("bush"), undefined as never);
    expect(bush.filter((p) => p.kind === "arc")).toHaveLength(0);
    expect(bush).toHaveLength(54);
  });
});

describe("vegetation in 3D (M5C.17)", () => {
  it("stands a trunk and a crown on the ground offset, up to the tree's height", () => {
    const solids = VEGETATION_SOLIDS.solids(tree(), undefined as never);
    expect(solids).toHaveLength(2);
    const heights = solids.flatMap((s) => zs(s.mesh.positions));
    expect(Math.min(...heights)).toBeCloseTo(300);
    expect(Math.max(...heights)).toBeCloseTo(300 + DEFAULT_VEGETATION.height);
    expect(solids.every((s) => s.material === "vegetation")).toBe(true);
  });

  it("makes a bush a crown alone, from the ground", () => {
    const [crown, ...rest] = VEGETATION_SOLIDS.solids(tree("bush"), undefined as never);
    expect(rest).toHaveLength(0);
    expect(Math.min(...zs(crown?.mesh.positions ?? []))).toBeCloseTo(300);
  });

  it("closes the ellipsoid with every triangle on its vertices", () => {
    const mesh = ellipsoid({ x: 0, y: 0, z: 0 }, { xy: 1000, z: 500 });
    expect(mesh.indices.every((i) => i < mesh.positions.length / 3)).toBe(true);
    expect(Math.max(...zs(mesh.positions))).toBeCloseTo(500);
  });
});

describe("tree placements for the realistic render (M5C.17)", () => {
  it("bases each tree on its level, its ground offset and every level that repeats it", () => {
    const placed = vegetationPlacements(
      model([tree("oak", "a"), { ...tree("pine", "b"), levelId: "one" as LevelId }]),
    );
    expect(placed.map((p) => [p.species, p.base.z])).toEqual([
      ["oak", 300],
      ["pine", 3300],
      ["pine", 6300],
    ]);
  });

  it("stands a tree whose level is gone on its ground offset", () => {
    const lost = { ...tree("oak", "a"), levelId: "gone" as LevelId };
    expect(vegetationPlacements(model([lost])).map((p) => p.base.z)).toEqual([300]);
  });

  it("follows the 3D view's phases, levels and exploded gap", () => {
    const demolished = { ...tree("ash", "d"), phase: "demolished" } as Element;
    const m = model([tree("oak", "a"), demolished]);
    expect(vegetationPlacements(m, { phases: new Set(["new"]) })).toHaveLength(1);
    expect(vegetationPlacements(m, { levels: new Set(["one" as LevelId]) })).toHaveLength(0);
    const exploded = vegetationPlacements(
      model([{ ...tree("oak", "a"), levelId: "one" as LevelId }]),
      { explode: 1000 },
    );
    expect(exploded.map((p) => p.base.z)).toEqual([4300, 8300]);
  });
});

describe("luminaires lit at night (M7.5)", () => {
  const lamp = (id: string, system: string, phase?: "demolished"): Element => ({
    id: id as ElementId,
    kind: "device",
    levelId: "one" as LevelId,
    props: { system, symbol: "spot", position: vec2(500, 600), rotation: 0, height: 2600 },
    ...(phase === undefined ? {} : { phase }),
  });

  it("places each lighting device at its height on every level that draws it", () => {
    const m = model([
      lamp("a", "lighting"),
      lamp("b", "electrical"),
      lamp("c", "lighting", "demolished"),
    ]);
    expect(luminairePlacements(m).map((p) => p.z)).toEqual([5600, 8600, 5600, 8600]);
    const shown = luminairePlacements(m, {
      phases: new Set(["new"]),
      levels: new Set(["two" as LevelId]),
    });
    expect(shown).toEqual([{ x: 500, y: 600, z: 8600 }]);
  });
});
