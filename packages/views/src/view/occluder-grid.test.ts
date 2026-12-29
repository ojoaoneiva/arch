import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { createOccluderGrid, type Tri } from "./occluder-grid.ts";
import type { Point3 } from "./section-frame.ts";

const at = (s: number, z: number, t: number): Point3 => ({ s, z, t });

/** An upright square facing the viewer, at one depth. */
const wall = (size: number, t: number): Tri[] => [
  [at(0, 0, t), at(size, 0, t), at(size, size, t)],
  [at(0, 0, t), at(size, size, t), at(0, size, t)],
];

describe("occluder grid", () => {
  it("hides what stands behind a large and a small face, and nothing in front", () => {
    for (const size of [80, 5000]) {
      const covered = createOccluderGrid(wall(size, 100));
      expect(covered(at(size / 2, size / 3, 200), 2)).toBe(true);
      expect(covered(at(size / 2, size / 3, 101), 2)).toBe(false);
      expect(covered(at(size / 2, size / 3, 50), 2)).toBe(false);
      expect(covered(at(size * 1.5, size / 3, 200), 2)).toBe(false);
    }
  });

  it("ignores a face seen edge-on", () => {
    const covered = createOccluderGrid([[at(0, 0, 0), at(0, 500, 0), at(0, 0, 900)]]);
    expect(covered(at(0, 100, 800), 2)).toBe(false);
  });

  it("answers the same in any order of samples", async () => {
    const covered = createOccluderGrid([...wall(80, 40), ...wall(3000, 900)]);
    const point = fc.record({
      s: fc.integer({ min: -500, max: 3500 }),
      z: fc.integer({ min: -500, max: 3500 }),
      t: fc.integer({ min: 0, max: 2000 }),
    });
    await fc.assert(
      fc.property(fc.array(point, { maxLength: 20 }), (points) => {
        const fresh = points.map((p) =>
          createOccluderGrid([...wall(80, 40), ...wall(3000, 900)])(p, 2),
        );
        expect(points.map((p) => covered(p, 2))).toEqual(fresh);
      }),
    );
  });
});
