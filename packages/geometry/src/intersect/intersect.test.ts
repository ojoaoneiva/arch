import { vec2 } from "@grafita/core";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { offsetPolyline } from "../offset/offset.ts";
import { lineLineHit, segmentArcIntersections, segmentIntersection } from "./intersect.ts";

describe("intersections", () => {
  it("crosses two segments and ignores parallel or missing ones", () => {
    expect(segmentIntersection(vec2(0, 0), vec2(10, 10), vec2(0, 10), vec2(10, 0))).toEqual(
      vec2(5, 5),
    );
    expect(segmentIntersection(vec2(0, 0), vec2(10, 0), vec2(0, 1), vec2(10, 1))).toBeUndefined();
    expect(segmentIntersection(vec2(0, 0), vec2(1, 0), vec2(5, -1), vec2(5, 1))).toBeUndefined();
    expect(lineLineHit(vec2(0, 0), vec2(1, 0), vec2(5, -1), vec2(5, 1))?.t).toBeCloseTo(5);
  });

  it("recovers the common point of two lines through it (property)", async () => {
    const c = fc.double({ min: -1e4, max: 1e4, noNaN: true });
    const angle = fc.double({ min: 0, max: Math.PI, noNaN: true });
    await fc.assert(
      fc.property(c, c, angle, fc.double({ min: 0.1, max: 3, noNaN: true }), (x, y, a, gap) => {
        const b = a + gap;
        const p = vec2(x, y);
        const hit = lineLineHit(
          vec2(x - 100 * Math.cos(a), y - 100 * Math.sin(a)),
          vec2(x + 50 * Math.cos(a), y + 50 * Math.sin(a)),
          vec2(x - 70 * Math.cos(b), y - 70 * Math.sin(b)),
          vec2(x + 30 * Math.cos(b), y + 30 * Math.sin(b)),
        );
        return hit !== undefined && Math.hypot(hit.point.x - p.x, hit.point.y - p.y) < 1e-6;
      }),
    );
  });

  it("crosses a segment with a circle and with an arc's sweep only", () => {
    const circle = { center: vec2(0, 0), radius: 10, startAngle: 0, sweep: 2 * Math.PI };
    expect(segmentArcIntersections(vec2(-20, 0), vec2(20, 0), circle)).toHaveLength(2);
    const upper = { ...circle, sweep: Math.PI / 2 };
    const hits = segmentArcIntersections(vec2(-20, 5), vec2(20, 5), upper);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.x).toBeGreaterThan(0);
  });
});

describe("offset", () => {
  it("offsets an open polyline with mitred corners", () => {
    const out = offsetPolyline([vec2(0, 0), vec2(100, 0), vec2(100, 100)], false, 10);
    expect(out[0]).toEqual(vec2(0, 10));
    expect(out[1]?.x).toBeCloseTo(90);
    expect(out[1]?.y).toBeCloseTo(10);
    expect(out[2]).toEqual(vec2(90, 100));
  });

  it("offsets a closed square inwards (counter-clockwise, left side)", () => {
    const square = [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)];
    const inner = offsetPolyline(square, true, 10);
    expect(inner[0]?.x).toBeCloseTo(10);
    expect(inner[0]?.y).toBeCloseTo(10);
    expect(inner[2]?.x).toBeCloseTo(90);
  });
});
