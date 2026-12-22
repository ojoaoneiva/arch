/** Edge cases of the curve helpers: arcs as cutters and boundaries, degenerate segments. */
import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { lineCircleParameters } from "../intersect/intersect.ts";
import {
  nearestParameter,
  pointAt,
  segmentParameter,
  type ArcCurve,
  type PathCurve,
} from "./curve.ts";
import { extendPath } from "./extend.ts";
import { offsetCurve } from "./offset-curve.ts";
import { cutParameters, trimCurve } from "./trim.ts";

const line = (ax: number, ay: number, bx: number, by: number): PathCurve => ({
  kind: "path",
  points: [vec2(ax, ay), vec2(bx, by)],
  closed: false,
});
const circle: ArcCurve = {
  kind: "arc",
  center: vec2(0, 0),
  radius: 10,
  startAngle: 0,
  sweep: 2 * Math.PI,
};
const upper: ArcCurve = { ...circle, sweep: Math.PI };

describe("curve parameters", () => {
  it("walks arcs and degenerate segments", () => {
    expect(pointAt(upper, 0.5).y).toBeCloseTo(10);
    expect(segmentParameter(vec2(1, 1), vec2(1, 1), vec2(5, 5))).toBe(0);
    const quarter: ArcCurve = { ...circle, sweep: Math.PI / 2 };
    expect(nearestParameter(quarter, vec2(5, 1))).toBeLessThan(1);
    expect(nearestParameter(quarter, vec2(1, -10))).toBe(0);
    expect(nearestParameter(quarter, vec2(-10, 1))).toBe(1);
  });

  it("finds line and circle crossings, a tangent and none", () => {
    expect(lineCircleParameters(vec2(0, 0), vec2(0, 0), vec2(0, 0), 1)).toEqual([]);
    expect(lineCircleParameters(vec2(-5, 5), vec2(5, 5), vec2(0, 0), 1)).toEqual([]);
    expect(lineCircleParameters(vec2(-1, 1), vec2(1, 1), vec2(0, 0), 1)).toEqual([0.5]);
  });
});

describe("trim, extend and offset against arcs", () => {
  it("trims a line by a circle and by a half arc", () => {
    expect(trimCurve(line(-20, 0, 20, 0), [circle], vec2(0, 0))).toHaveLength(2);
    expect(cutParameters(line(-20, 5, 20, 5), [upper])).toHaveLength(2);
    expect(cutParameters(line(-20, -5, 20, -5), [upper])).toEqual([]);
    expect(cutParameters(line(30, 0, 40, 0), [circle])).toEqual([]);
  });

  it("trims an arc by lines and ignores arc cutters", () => {
    expect(cutParameters(upper, [line(0, -20, 0, 20)])).toHaveLength(1);
    expect(cutParameters(upper, [circle])).toEqual([]);
  });

  it("extends a line to a circle and to a half arc", () => {
    const toCircle = extendPath(line(-30, 0, -20, 0), [circle], vec2(-20, 0));
    expect(toCircle?.points.at(-1)?.x).toBeCloseTo(-10);
    const toUpper = extendPath(line(0, 30, 0, 20), [upper], vec2(0, 20));
    expect(toUpper?.points.at(-1)?.y).toBeCloseTo(10);
    expect(extendPath(line(0, -30, 0, -20), [upper], vec2(0, -20))?.points.at(-1)?.y).toBeCloseTo(
      10,
    );
    expect(extendPath({ ...line(0, 0, 1, 0), closed: true }, [circle], vec2(1, 0))).toBeUndefined();
  });

  it("refuses a zero offset and a collapsed arc", () => {
    expect(offsetCurve(circle, 0, vec2(20, 0))).toBeUndefined();
    expect(offsetCurve(circle, 20, vec2(1, 0))).toBeUndefined();
    expect(offsetCurve(circle, 2, vec2(20, 0))).toMatchObject({ radius: 12 });
  });
});
