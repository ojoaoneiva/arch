import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { vec2 } from "@grafita/core";
import type { Mesh } from "../polygon/mesh.ts";
import { carveSurface } from "./carve.ts";
import { terrainTin, tinMesh } from "./tin.ts";

const lot = [vec2(0, 0), vec2(20_000, 0), vec2(20_000, 10_000), vec2(0, 10_000)];
const slope = lot.map((p) => ({ ...p, z: p.x / 10 }));
const ground = tinMesh(terrainTin(lot, slope));
const rect = (x: number, y: number, w: number, h: number) => [
  vec2(x, y),
  vec2(x + w, y),
  vec2(x + w, y + h),
  vec2(x, y + h),
];

/** Twice the area seen from above; negative faces would point down. */
const areas = ({ positions: p, indices }: Mesh): number[] => {
  const out: number[] = [];
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const i = (indices[t + k] ?? 0) * 3;
      return [p[i] ?? 0, p[i + 1] ?? 0] as const;
    }) as [readonly [number, number], readonly [number, number], readonly [number, number]];
    out.push(((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2);
  }
  return out;
};
const total = (mesh: Mesh): number => areas(mesh).reduce((sum, a) => sum + a, 0);

describe("carveSurface", () => {
  it("leaves the ground alone without holes", () => {
    expect(carveSurface(ground, [])).toBe(ground);
  });

  it("takes out the hole's area, faces still up and on the slope (property)", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 9_000 }),
        fc.integer({ min: 100, max: 4_000 }),
        fc.integer({ min: 200, max: 10_000 }),
        fc.integer({ min: 200, max: 5_000 }),
        (x, y, w, h) => {
          const carved = carveSurface(ground, [rect(x, y, w, h)]);
          expect(total(carved)).toBeCloseTo(200e6 - w * h, -2);
          expect(Math.min(...areas(carved))).toBeGreaterThanOrEqual(-1e-3);
          for (let i = 0; i < carved.positions.length; i += 3)
            expect(carved.positions[i + 2]).toBeCloseTo((carved.positions[i] ?? 0) / 10, 3);
        },
      ),
    );
  });

  it("only takes what the hole and the lot share", () => {
    const carved = carveSurface(ground, [rect(18_000, 8_000, 5_000, 5_000)]);
    expect(total(carved)).toBeCloseTo(200e6 - 2_000 * 2_000, -2);
  });
});
