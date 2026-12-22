import { length2, sub2, vec2 } from "@grafita/core";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { closestPointOnSegment, distanceToSegment, segmentDistance } from "./segment.ts";

const point = fc.record({
  x: fc.double({ min: -1e6, max: 1e6, noNaN: true }),
  y: fc.double({ min: -1e6, max: 1e6, noNaN: true }),
});

describe("segment", () => {
  it("projects inside the segment and clamps to the ends", () => {
    const a = vec2(0, 0);
    const b = vec2(10, 0);
    expect(closestPointOnSegment(vec2(4, 3), a, b)).toEqual(vec2(4, 0));
    expect(closestPointOnSegment(vec2(-5, 2), a, b)).toEqual(a);
    expect(closestPointOnSegment(vec2(15, -2), a, b)).toEqual(b);
    expect(distanceToSegment(vec2(4, 3), a, b)).toBe(3);
  });

  it("treats a degenerate segment as a point", () => {
    expect(distanceToSegment(vec2(3, 4), vec2(0, 0), vec2(0, 0))).toBe(5);
    expect(segmentDistance(vec2(3, 4), vec2(0, 0), vec2(0, 0))).toBe(5);
  });

  it("is never farther than either end point (property)", async () => {
    await fc.assert(
      fc.property(point, point, point, (p, a, b) => {
        const d = distanceToSegment(p, a, b);
        const slack = 1e-6 * (1 + length2(sub2(p, a)) + length2(sub2(p, b)));
        expect(d).toBeLessThanOrEqual(length2(sub2(p, a)) + slack);
        expect(d).toBeLessThanOrEqual(length2(sub2(p, b)) + slack);
        expect(Math.abs(segmentDistance(p, a, b) - d)).toBeLessThanOrEqual(slack);
      }),
      { numRuns: 500 },
    );
  });
});
