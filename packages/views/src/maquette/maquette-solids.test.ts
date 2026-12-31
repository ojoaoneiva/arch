import { TERRAIN, vec2, type Element, type Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { houseElements, id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { registries } from "../testing/view-testing.ts";
import { deriveSolids, type Solid } from "../solids/solids.ts";
import { box } from "@grafita/geometry";
import { ballTree } from "./ball-tree.ts";
import { maquetteSolids } from "./maquette-solids.ts";

const lot = [
  vec2(-12_000, -10_000),
  vec2(18_000, -10_000),
  vec2(18_000, 14_000),
  vec2(-12_000, 14_000),
];
const terrain = (points: { x: number; y: number; z: number }[]): Element => ({
  id: id(90),
  kind: TERRAIN,
  levelId: LEVEL,
  props: { boundary: lot, points, interval: 500, setback: 0 },
});
const slab: Element = {
  id: id(91),
  kind: "slab",
  levelId: LEVEL,
  props: {
    boundary: [vec2(0, 0), vec2(6000, 0), vec2(6000, 4000), vec2(0, 4000)],
    thickness: 150,
    offset: 0,
  },
};
const SLOPE = [
  { x: -11_000, y: -9000, z: -1500 },
  { x: 17_000, y: -9000, z: -1200 },
  { x: 17_000, y: 13_000, z: 1700 },
  { x: -11_000, y: 13_000, z: 1600 },
];
const modelWith = (...more: Element[]): Model => modelOf([...houseElements(), ...more]);
const made = (model: Model, kind: "paper" | "wood" = "paper"): readonly Solid[] =>
  maquetteSolids(model, deriveSolids(model, registries.solids), kind);
const range = (solid: Solid): readonly number[] => {
  const zs = solid.mesh.positions.filter((_, i) => i % 3 === 2);
  return [Math.min(...zs), Math.max(...zs)];
};
const ofTerrain = (solids: readonly Solid[], material: Solid["material"]) =>
  solids.filter((s) => s.source === id(90) && s.material === material);

describe("the model as a maquette (M10.15)", () => {
  it("piles the terrain up in plates of the contour interval, over a thick base", () => {
    const plates = ofTerrain(made(modelWith(terrain(SLOPE))), "terrain");
    const tops = plates.map((s) => range(s)[1] ?? 0);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops.slice(1).map((z, i) => Math.round(z - (tops[i] ?? 0))))).toEqual(
      new Set([500]),
    );
    expect(tops.at(-1)).toBeLessThanOrEqual(1700);
    expect(range(plates[0] as Solid)[0]).toBeLessThan(-3000);
  });

  it("levels the ground under the building with a board flush with its slab", () => {
    const solids = made(modelWith(terrain(SLOPE), slab));
    const [board] = ofTerrain(solids, "slab");
    const slabs = solids.filter((s) => s.source === id(91));
    expect(range(board as Solid)[1]).toBeCloseTo(Math.min(...slabs.map((s) => range(s)[0] ?? 0)));
    // The plates higher than the board leave it free.
    const plan = (s: Solid) =>
      s.mesh.positions
        .filter((_, i) => i % 3 === 0)
        .some((x, i) => {
          const y = s.mesh.positions[i * 3 + 1] ?? 0;
          return x > 100 && x < 5900 && y > 100 && y < 3900;
        });
    expect(ofTerrain(solids, "terrain").some(plan)).toBe(false);
  });

  it("stands a ball on a stick for a tree, a ball alone for a shrub, in the plant's room", () => {
    const plant = (height: number): Solid => ({
      source: id(92),
      material: "vegetation",
      proxy: true,
      mesh: box({ x: 5000, y: 0 }, { x: 4000, y: 3000, z0: 100, z1: 100 + height }),
    });
    const [crown, trunk] = ballTree(plant(6000)) as [Solid, Solid];
    expect(range(crown)[1]).toBeCloseTo(6100);
    expect(range(trunk)[0]).toBeCloseTo(100);
    expect(range(trunk)[1]).toBeGreaterThan(range(crown)[0] ?? Infinity);
    expect(trunk.material).toBe("frame");
    const shrub = ballTree(plant(1200));
    expect(shrub).toHaveLength(1);
    expect(range(shrub[0] as Solid).map(Math.round)).toEqual([100, 1300]);
    expect(maquetteSolids(modelWith(), [plant(1200)], "wood")).toEqual(shrub);
  });

  it("keeps what is painted or natural out, and changes nothing else", () => {
    const model = modelWith(terrain(SLOPE.map((p) => ({ ...p, z: 0 }))));
    const plates = ofTerrain(made(model), "terrain");
    expect(plates.every((s) => s.color === undefined && s.finish === undefined)).toBe(true);
    const plain = modelWith();
    const solids = deriveSolids(plain, registries.solids);
    expect(maquetteSolids(plain, solids, "wood")).toEqual(solids);
  });

  it("glues the stairs in balsa on paper only, and keeps each piece's level and fading", () => {
    const stair: Element = {
      id: id(93),
      kind: "stair",
      levelId: LEVEL,
      props: {
        start: vec2(0, 0),
        rotation: 0,
        shape: "straight",
        turn: "left",
        width: 1000,
        risers: 16,
        riserHeight: 175,
        tread: 280,
      },
    };
    const materials = (kind: "paper" | "wood") =>
      new Set(
        made(modelWith(stair), kind)
          .filter((s) => s.source === id(93))
          .map((s) => s.material),
      );
    expect(materials("paper")).toEqual(new Set(["frame"]));
    expect(materials("wood").has("frame")).toBe(false);
    const model = modelWith(terrain(SLOPE), slab);
    const faded = deriveSolids(model, registries.solids).map((s) => ({
      ...s,
      level: LEVEL,
      faded: true as const,
      pickThrough: true as const,
    }));
    const pieces = maquetteSolids(model, faded, "paper").filter((s) => s.source === id(90));
    expect(pieces.length).toBeGreaterThan(3);
    expect(
      pieces.every((s) => s.level === LEVEL && s.faded === true && s.pickThrough === true),
    ).toBe(true);
  });

  it("makes a flat lot one plate over its base", () => {
    const flat = modelWith(terrain(SLOPE.map((p) => ({ ...p, z: 0 }))));
    const plates = ofTerrain(made(flat), "terrain");
    expect(Math.max(...plates.map((s) => range(s)[1] ?? 0))).toBeCloseTo(0);
    expect(new Set(plates.map((s) => Math.round(range(s)[1] ?? 0))).size).toBe(plates.length);
  });
});
