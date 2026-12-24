import { vec2 } from "@grafita/core";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { clipSegment } from "./clip-segment.ts";
import { insidePolygon } from "./hatch.ts";

// An L-shaped room: concave, so one line can enter, leave and enter again.
const L = [vec2(0, 0), vec2(100, 0), vec2(100, 40), vec2(40, 40), vec2(40, 100), vec2(0, 100)];

describe("clipSegment", () => {
  it("keeps the pieces inside a concave boundary", () => {
    const pieces = clipSegment(L, vec2(-10, 70), vec2(110, 70));
    expect(pieces).toHaveLength(1);
    expect(pieces[0]?.[0].x).toBeCloseTo(0);
    expect(pieces[0]?.[1].x).toBeCloseTo(40);
    const diagonal = clipSegment(L, vec2(10, 110), vec2(110, 10));
    expect(diagonal).toHaveLength(2);
  });

  it("keeps a segment wholly inside and drops one wholly outside", () => {
    expect(clipSegment(L, vec2(10, 10), vec2(20, 20))).toHaveLength(1);
    expect(clipSegment(L, vec2(60, 60), vec2(90, 90))).toHaveLength(0);
  });

  it("only returns pieces whose points are inside (property)", async () => {
    const point = fc.record({
      x: fc.integer({ min: -50, max: 150 }),
      y: fc.integer({ min: -50, max: 150 }),
    });
    await fc.assert(
      fc.property(point, point, (a, b) => {
        for (const [p, q] of clipSegment(L, vec2(a.x, a.y), vec2(b.x, b.y))) {
          const mid = vec2((p.x + q.x) / 2, (p.y + q.y) / 2);
          expect(insidePolygon(L, mid)).toBe(true);
        }
      }),
    );
  });
});
