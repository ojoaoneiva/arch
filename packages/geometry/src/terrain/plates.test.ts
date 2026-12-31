import { vec2 } from "@grafita/core";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { area, pointInRing, type Ring } from "../polygon/polygon.ts";
import { extrudeOutline, extrudePolygon, MAX_PLATES, terrainPlates } from "./plates.ts";
import type { Outline } from "./plates.ts";
import { terrainTin, type Point3 } from "./tin.ts";

const LOT: Ring = [vec2(0, 0), vec2(40_000, 0), vec2(40_000, 30_000), vec2(0, 30_000)];
const slope: readonly Point3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 40_000, y: 0, z: 200 },
  { x: 18_000, y: 14_000, z: 2600 },
  { x: 40_000, y: 30_000, z: 4100 },
  { x: 0, y: 30_000, z: 3600 },
];
const covers = (outline: Outline, p: { x: number; y: number }): boolean =>
  outline.some(([outer = [], ...holes]) => {
    return pointInRing(p, outer) && !holes.some((hole) => pointInRing(p, hole));
  });
const areaOf = (outline: Outline): number =>
  outline.reduce(
    (sum, [outer = [], ...holes]) => sum + area(outer) - holes.reduce((s, h) => s + area(h), 0),
    0,
  );
/** Volume by the divergence theorem: positive when every face looks outwards. */
const volume = ({ positions: p, indices }: ReturnType<typeof extrudeOutline>): number => {
  let six = 0;
  const at = (k: number) => [p[k * 3] ?? 0, p[k * 3 + 1] ?? 0, p[k * 3 + 2] ?? 0] as const;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [at(indices[i] ?? 0), at(indices[i + 1] ?? 0), at(indices[i + 2] ?? 0)];
    six +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return six / 6;
};

describe("the terrain as a stack of plates (M10.15)", () => {
  it("has one plate for each contour, the lowest over the whole lot", () => {
    const plates = terrainPlates(terrainTin(LOT, slope), { boundary: LOT, interval: 1000 });
    expect(plates.map((p) => p.top)).toEqual([0, 1000, 2000, 3000, 4000]);
    expect(plates[0]?.outline).toEqual([[LOT]]);
    const areas = plates.map((p) => areaOf(p.outline));
    expect(areas).toEqual([...areas].sort((a, b) => b - a));
  });

  it("never hangs a plate over nothing (property)", async () => {
    const spot = fc.record({
      x: fc.integer({ min: 500, max: 39_500 }),
      y: fc.integer({ min: 500, max: 29_500 }),
      z: fc.integer({ min: -3000, max: 6000 }),
    });
    await fc.assert(
      fc.property(fc.array(spot, { minLength: 3, maxLength: 12 }), spot, (spots, p) => {
        const plates = terrainPlates(terrainTin(LOT, spots), { boundary: LOT, interval: 700 });
        const holds = plates.map(({ outline }) => covers(outline, p));
        const first = holds.indexOf(false);
        expect(first === -1 || !holds.slice(first).includes(true)).toBe(true);
      }),
      { numRuns: 60 },
    );
  });

  it("rounds the contour and keeps the lot's sides straight", () => {
    const [, second] = terrainPlates(terrainTin(LOT, slope), { boundary: LOT, interval: 1000 });
    const ring = second?.outline[0]?.[0] ?? [];
    expect(ring.length).toBeGreaterThan(12);
    expect(ring).toContainEqual(vec2(0, 30_000));
    expect(ring.every((p) => p.x >= 0 && p.x <= 40_000 && p.y >= 0 && p.y <= 30_000)).toBe(true);
  });

  it("is a single plate where the ground is flat, and never too many", () => {
    const flat = slope.map((p) => ({ ...p, z: 0 }));
    const one = terrainPlates(terrainTin(LOT, flat), { boundary: LOT, interval: 500 });
    expect(areaOf(one[0]?.outline ?? [])).toBeCloseTo(area(LOT));
    expect(one.length).toBe(1);
    const thin = terrainPlates(terrainTin(LOT, slope), { boundary: LOT, interval: 5 });
    expect(thin.length).toBeLessThanOrEqual(MAX_PLATES + 2);
    expect(terrainPlates(terrainTin(LOT, slope), { boundary: LOT, interval: 0 })).toEqual([]);
  });

  it("extrudes a plate with holes into a closed solid that looks outwards", () => {
    const hole: Ring = [vec2(10, 10), vec2(20, 10), vec2(20, 20), vec2(10, 20)];
    const outer: Ring = [vec2(0, 0), vec2(100, 0), vec2(100, 50), vec2(0, 50)];
    expect(volume(extrudePolygon([outer, hole], 0, 10))).toBeCloseTo((5000 - 100) * 10);
    const turned = [[...outer].reverse(), [...hole].reverse()];
    expect(volume(extrudeOutline([turned], -5, 5))).toBeCloseTo((5000 - 100) * 10);
    expect(extrudePolygon([outer, hole], 5, 5).indices).toEqual([]);
  });
});
