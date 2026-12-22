/** Edge cases of the primitive helpers: text, circles, degenerate lines and mirrored arcs. */
import { reflection, scaling, vec2, type ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { crossings, fixedPoints, nearestOn, perpendicularFoot } from "../snap/snap-points.ts";
import type { ArcPrimitive, DrawingPrimitive, LinePrimitive, TextPrimitive } from "./primitives.ts";
import { segmentCount, segmentsOf } from "./tessellate.ts";
import { transformPrimitive } from "./transform-primitive.ts";

const source = "e" as ElementId;
const text: TextPrimitive = {
  kind: "text",
  source,
  position: vec2(5, 5),
  text: "A",
  height: 10,
  rotation: 0,
  align: "left",
  style: "detail",
};
const circle: ArcPrimitive = {
  kind: "arc",
  source,
  center: vec2(0, 0),
  radius: 10,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style: "detail",
};
const quarter: ArcPrimitive = { ...circle, sweep: Math.PI / 2 };
const line = (ax: number, ay: number, bx: number, by: number): LinePrimitive => ({
  kind: "line",
  source,
  a: vec2(ax, ay),
  b: vec2(bx, by),
  style: "detail",
});

describe("snap points of every primitive", () => {
  it("gives the text position, a circle's center and an arc's ends", () => {
    expect(fixedPoints(text)).toEqual([{ kind: "endpoint", point: vec2(5, 5) }]);
    expect(fixedPoints(circle)).toEqual([{ kind: "center", point: vec2(0, 0) }]);
    expect(fixedPoints(quarter)).toHaveLength(4);
  });

  it("finds nearest and perpendicular points, or none", () => {
    expect(nearestOn(text, vec2(0, 0))).toBeUndefined();
    expect(nearestOn(circle, vec2(0, 0))).toBeUndefined();
    expect(nearestOn(circle, vec2(20, 0))).toEqual(vec2(10, 0));
    expect(nearestOn(quarter, vec2(-20, 0))).toBeUndefined();
    expect(perpendicularFoot(text, vec2(0, 0))).toBeUndefined();
    expect(perpendicularFoot(quarter, vec2(0, 20))?.y).toBeCloseTo(10);
    expect(perpendicularFoot(line(1, 1, 1, 1), vec2(0, 0))).toBeUndefined();
    expect(perpendicularFoot(line(0, 0, 10, 0), vec2(20, 5))).toBeUndefined();
    expect(perpendicularFoot(line(0, 0, 10, 0), vec2(4, 5))).toEqual(vec2(4, 0));
  });

  it("crosses lines with arcs both ways and ignores the rest", () => {
    const across = line(-20, 0, 20, 0);
    expect(crossings(across, circle)).toHaveLength(2);
    expect(crossings(circle, across)).toHaveLength(2);
    expect(crossings(circle, quarter)).toEqual([]);
    expect(crossings(line(0, 0, 1, 0), line(0, 5, 1, 5))).toEqual([]);
  });
});

describe("tessellation and transforms", () => {
  it("gives text no segments", () => {
    expect(segmentsOf(text)).toEqual([]);
    expect(segmentCount(text)).toBe(0);
    expect(segmentCount(line(0, 0, 1, 0))).toBe(1);
    expect(segmentCount(circle)).toBe(segmentsOf(circle).length);
  });

  it("scales text and mirrors arcs", () => {
    const scaled = transformPrimitive(text, scaling(vec2(0, 0), 2)) as TextPrimitive;
    expect(scaled.height).toBe(20);
    expect(scaled.position).toEqual(vec2(10, 10));
    const mirrored = transformPrimitive(quarter, reflection(vec2(0, 0), vec2(1, 0)));
    const arc = mirrored as ArcPrimitive;
    expect(arc.startAngle).toBeCloseTo(-Math.PI / 2);
    expect(arc.sweep).toBe(quarter.sweep);
    const moved: DrawingPrimitive = transformPrimitive(line(0, 0, 1, 0), scaling(vec2(0, 0), 3));
    expect(moved).toMatchObject({ b: vec2(3, 0) });
  });
});
