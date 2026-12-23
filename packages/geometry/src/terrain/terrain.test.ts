import { vec2 } from "@grafita/core";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { area } from "../polygon/polygon.ts";
import { contourSegments, MAX_CONTOUR_SEGMENTS } from "./contours.ts";
import {
  interpolatedHeight,
  terrainTin,
  tinMesh,
  tinRange,
  upwardTriangle,
  type Tin,
} from "./tin.ts";

const square = [vec2(0, 0), vec2(10_000, 0), vec2(10_000, 10_000), vec2(0, 10_000)];
/** A slope rising 1 m every 10 m eastwards: z = x / 10. */
const slope = [
  vec2(0, 0),
  vec2(10_000, 0),
  vec2(10_000, 10_000),
  vec2(0, 10_000),
  vec2(5000, 5000),
].map((p) => ({ ...p, z: p.x / 10 }));

const triangleAreas = (tin: Tin): number => {
  let sum = 0;
  for (let i = 0; i < tin.triangles.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => tin.points[tin.triangles[i + k] ?? 0] ?? vec2(0, 0));
    if (a === undefined || b === undefined || c === undefined) continue;
    const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    expect(cross).toBeGreaterThanOrEqual(0);
    sum += cross / 2;
  }
  return sum;
};

describe("terrain TIN", () => {
  it("covers the lot with upward triangles", () => {
    const tin = terrainTin(square, slope);
    expect(triangleAreas(tin)).toBeCloseTo(area(square), 0);
    expect(tinRange(tin)).toEqual([0, 1000]);
    const mesh = tinMesh(tin);
    expect(mesh.positions).toHaveLength(tin.points.length * 3);
  });

  it("turns clockwise triangles upward and has no range when empty", () => {
    const pts = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
    ];
    expect(upwardTriangle(pts, [0, 1, 2])).toEqual([0, 1, 2]);
    expect(upwardTriangle(pts, [0, 2, 1])).toEqual([0, 1, 2]);
    expect(tinRange({ points: [], triangles: [] })).toEqual([0, 0]);
  });

  it("drops the triangles outside a concave lot", () => {
    const l = [
      vec2(0, 0),
      vec2(10_000, 0),
      vec2(10_000, 4000),
      vec2(4000, 4000),
      vec2(4000, 10_000),
      vec2(0, 10_000),
    ];
    expect(triangleAreas(terrainTin(l, []))).toBeLessThanOrEqual(area(l) + 1);
  });

  it("gives the lot corners the height of the nearest spots", () => {
    expect(interpolatedHeight([], vec2(0, 0))).toBe(0);
    expect(interpolatedHeight([{ x: 0, y: 0, z: 300 }], vec2(0, 0))).toBe(300);
    const mid = interpolatedHeight(
      [
        { x: 0, y: 0, z: 0 },
        { x: 2000, y: 0, z: 1000 },
      ],
      vec2(1000, 0),
    );
    expect(mid).toBeCloseTo(500);
    expect(terrainTin([vec2(0, 0), vec2(0, 0), vec2(0, 0)], []).triangles).toEqual([]);
  });

  it("keeps every interpolated height within the spots' range", async () => {
    const spot = fc.record({
      x: fc.integer({ min: -5000, max: 5000 }),
      y: fc.integer({ min: -5000, max: 5000 }),
      z: fc.integer({ min: -3000, max: 3000 }),
    });
    await fc.assert(
      fc.property(fc.array(spot, { minLength: 1, maxLength: 20 }), spot, (spots, p) => {
        const h = interpolatedHeight(spots, p);
        const zs = spots.map((s) => s.z);
        return h >= Math.min(...zs) - 1e-6 && h <= Math.max(...zs) + 1e-6;
      }),
    );
  });
});

describe("contour lines", () => {
  it("draws a straight contour every interval across a slope, majors every fifth", () => {
    const segments = contourSegments(terrainTin(square, slope), 100);
    const heights = [...new Set(segments.map((s) => s.z))].sort((a, b) => a - b);
    expect(heights).toEqual([100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]);
    for (const s of segments) {
      expect(s.a.x).toBeCloseTo(s.z * 10);
      expect(s.b.x).toBeCloseTo(s.z * 10);
    }
    expect(segments.find((s) => s.z === 500)?.major).toBe(true);
    expect(segments.find((s) => s.z === 300)?.major).toBe(false);
  });

  it("draws nothing on flat ground or without an interval, and caps a dense surface", () => {
    expect(contourSegments(terrainTin(square, []), 100)).toEqual([]);
    expect(contourSegments(terrainTin(square, slope), 0)).toEqual([]);
    const steep = slope.map((p) => ({ ...p, z: p.x * 100 }));
    expect(contourSegments(terrainTin(square, steep), 1).length).toBe(MAX_CONTOUR_SEGMENTS);
  });
});
