import { describe, expect, it } from "vitest";
import { coverOf, covered, scatterGrass, seededRandom, TUFT_STRIDE } from "./grass-scatter.ts";
import { projectionAxes, sceneGeometry, toScene, upwardArea } from "./realistic-geometry.ts";
import { TREE_PRESETS, treeTransform, variantOf, type TreeRequest } from "./tree-placement.ts";

/** A 10 × 10 m square of ground at z = 0 (mm, Z up), two triangles facing up. */
const ground = {
  positions: [0, 0, 0, 10_000, 0, 0, 10_000, 10_000, 0, 0, 10_000, 0],
  indices: [0, 1, 2, 0, 2, 3],
};
/** A 2 × 2 m slab from 4 to 6 m, 10 cm above the ground. */
const slab = {
  positions: [4000, 4000, 100, 6000, 4000, 100, 6000, 6000, 100],
  indices: [0, 1, 2],
};

describe("realistic geometry (M5C.16)", () => {
  it("turns model millimetres with Z up into metres with Y up, north to −z", () => {
    expect(toScene({ x: 1000, y: 2000, z: 3000 })).toEqual([1, 3, -2]);
  });

  it("projects each face's texture from the plane it faces most", () => {
    expect(projectionAxes([1, 0, 0])).toEqual([2, 1]);
    expect(projectionAxes([0, 1, 0])).toEqual([0, 2]);
    expect(projectionAxes([0, 0.2, -0.9])).toEqual([0, 1]);
  });

  it("unshares the vertices, faces the floor up and textures it in metres", () => {
    const g = sceneGeometry(ground);
    expect(g.positions).toHaveLength(18);
    expect([...g.normals.slice(0, 3)].map((v) => Math.round(v) || 0)).toEqual([0, 1, 0]);
    expect(Math.max(...g.uvs)).toBeCloseTo(10);
    expect(upwardArea(g, 0.85)).toBeCloseTo(100);
  });

  it("keeps a degenerate triangle finite", () => {
    const g = sceneGeometry({ positions: [0, 0, 0, 1000, 0, 0, 2000, 0, 0], indices: [0, 1, 2] });
    expect([...g.normals].every(Number.isFinite)).toBe(true);
    expect(upwardArea(g, -1)).toBe(0);
  });
});

describe("grass (M5C.17)", () => {
  it("repeats its random numbers for the same seed", () => {
    const [a, b] = [seededRandom(5), seededRandom(5)];
    const run = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(run);
    expect(run.every((v) => v >= 0 && v < 1)).toBe(true);
  });

  it("scatters tufts on the ground but none under the slab", () => {
    const cover = coverOf([sceneGeometry(slab)]);
    expect(covered(cover, 5, 0, -5)).toBe(true);
    expect(covered(cover, 1, 0, -1)).toBe(false);
    const tufts = scatterGrass([sceneGeometry(ground)], cover, {
      density: 20,
      max: 10_000,
      seed: 1,
    });
    const count = tufts.length / TUFT_STRIDE;
    expect(count).toBeGreaterThan(1500);
    expect(count).toBeLessThan(2100);
    for (let i = 0; i < tufts.length; i += TUFT_STRIDE) {
      const [x, z] = [tufts[i] ?? 0, tufts[i + 2] ?? 0];
      expect(x >= 4 && x < 6 && z > -6 && z <= -4).toBe(false);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(10);
    }
  });

  it("thins the lawn to stay under the most tufts", () => {
    const tufts = scatterGrass([sceneGeometry(ground)], new Map(), {
      density: 40,
      max: 500,
      seed: 2,
    });
    expect(tufts.length / TUFT_STRIDE).toBeLessThanOrEqual(500);
    expect(tufts.length / TUFT_STRIDE).toBeGreaterThan(400);
  });
});

describe("trees (M5C.17)", () => {
  const oak: TreeRequest = {
    base: { x: 2000, y: 3000, z: 500 },
    rotation: 0,
    species: "oak",
    height: 7000,
    canopy: 6000,
    seed: 3,
  };

  it("grows each species from its own presets, a few shapes each", () => {
    const keys = new Set(Array.from({ length: 40 }, (_, seed) => variantOf({ ...oak, seed }).key));
    expect(keys.size).toBe(TREE_PRESETS.oak.length * 2);
    expect(variantOf({ ...oak, species: "bush" }).preset).toMatch(/^Bush/);
    expect(variantOf(oak)).toEqual(variantOf({ ...oak }));
  });

  it("dresses the ipês in flowers, their shapes apart from the same preset's leaves", () => {
    const yellow = variantOf({ ...oak, species: "ipe-yellow" });
    const purple = variantOf({ ...oak, species: "ipe-purple" });
    expect(yellow.blossom).toEqual([0.98, 0.8, 0.16]);
    expect(yellow.key).toMatch(/@ipe-yellow$/);
    expect(purple.key).not.toBe(yellow.key);
    expect(variantOf(oak).blossom).toBeUndefined();
  });

  it("stands the tree on its base and stretches it to its height and canopy", () => {
    const t = treeTransform(oak, { height: 14, width: 12 });
    expect(t.position).toEqual([2, 0.5, -3]);
    expect(t.scale).toEqual([0.5, 0.5, 0.5]);
  });

  it("keeps a squeezed canopy within the shape's proportion", () => {
    const narrow = treeTransform({ ...oak, canopy: 1000 }, { height: 7, width: 6 });
    expect(narrow.scale[0]).toBeCloseTo(0.7);
    const wide = treeTransform({ ...oak, canopy: 30_000 }, { height: 7, width: 6 });
    expect(wide.scale[0]).toBeCloseTo(1.4);
    expect(treeTransform({ ...oak, seed: 4 }, { height: 7, width: 6 }).turn).not.toBe(
      treeTransform(oak, { height: 7, width: 6 }).turn,
    );
  });
});
