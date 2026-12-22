import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import type { ArcCurve, PathCurve } from "./curve.ts";
import { extendPath } from "./extend.ts";
import { distanceToCurve, offsetCurve } from "./offset-curve.ts";
import { keptIntervals, trimCurve } from "./trim.ts";

const line = (ax: number, ay: number, bx: number, by: number): PathCurve => ({
  kind: "path",
  points: [vec2(ax, ay), vec2(bx, by)],
  closed: false,
});

describe("trim", () => {
  it("drops the middle of a line between two cutters", () => {
    const pieces = trimCurve(
      line(0, 0, 100, 0),
      [line(30, -10, 30, 10), line(70, -10, 70, 10)],
      vec2(50, 1),
    );
    expect(pieces).toHaveLength(2);
    expect(pieces?.[0]).toMatchObject({ points: [vec2(0, 0), vec2(30, 0)] });
    expect(pieces?.[1]).toMatchObject({ points: [vec2(70, 0), vec2(100, 0)] });
  });

  it("drops an end piece and refuses when nothing crosses", () => {
    const pieces = trimCurve(line(0, 0, 100, 0), [line(30, -10, 30, 10)], vec2(10, 0));
    expect(pieces).toEqual([{ kind: "path", points: [vec2(30, 0), vec2(100, 0)], closed: false }]);
    expect(trimCurve(line(0, 0, 100, 0), [line(0, 50, 100, 50)], vec2(10, 0))).toBeUndefined();
  });

  it("opens a circle between two crossings, keeping the far side", () => {
    const circle: ArcCurve = {
      kind: "arc",
      center: vec2(0, 0),
      radius: 10,
      startAngle: 0,
      sweep: 2 * Math.PI,
    };
    const pieces = trimCurve(circle, [line(-20, 0, 20, 0)], vec2(0, 10));
    expect(pieces).toHaveLength(1);
    const arc = pieces?.[0] as ArcCurve;
    expect(arc.sweep).toBeCloseTo(Math.PI);
    expect(Math.sin(arc.startAngle + arc.sweep / 2)).toBeCloseTo(-1);
  });

  it("wraps around a closed square", () => {
    const square: PathCurve = {
      kind: "path",
      points: [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)],
      closed: true,
    };
    const pieces = trimCurve(square, [line(50, -10, 50, 10), line(50, 90, 50, 110)], vec2(90, 50));
    expect(pieces?.[0]?.kind).toBe("path");
    const kept = pieces?.[0] as PathCurve;
    expect(kept.points[0]).toEqual(vec2(50, 100));
    expect(kept.points.at(-1)).toEqual(vec2(50, 0));
    expect(kept.points).toHaveLength(4);
  });

  it("computes kept intervals on open and closed spans", () => {
    expect(keptIntervals([0.3, 0.7], 0.5, 1, false)).toEqual([
      [0, 0.3],
      [0.7, 1],
    ]);
    const wrapped = keptIntervals([0.2, 0.6], 0.8, 1, true)?.[0];
    expect(wrapped?.[0]).toBeCloseTo(0.2);
    expect(wrapped?.[1]).toBeCloseTo(0.6);
    expect(keptIntervals([0.2], 0.8, 1, true)).toBeUndefined();
  });
});

describe("extend", () => {
  it("extends the nearest end to the closest boundary", () => {
    const extended = extendPath(
      line(0, 0, 50, 0),
      [line(80, -10, 80, 10), line(120, -10, 120, 10)],
      vec2(45, 0),
    );
    expect(extended?.points[1]?.x).toBeCloseTo(80);
    const back = extendPath(line(0, 0, 50, 0), [line(-30, -10, -30, 10)], vec2(5, 0));
    expect(back?.points[0]?.x).toBeCloseTo(-30);
    expect(extendPath(line(0, 0, 50, 0), [line(0, 10, 50, 10)], vec2(45, 0))).toBeUndefined();
  });

  it("extends to a circle", () => {
    const circle: ArcCurve = {
      kind: "arc",
      center: vec2(100, 0),
      radius: 10,
      startAngle: 0,
      sweep: 2 * Math.PI,
    };
    expect(extendPath(line(0, 0, 50, 0), [circle], vec2(50, 0))?.points[1]?.x).toBeCloseTo(90);
  });
});

describe("offset curve", () => {
  it("offsets a line to the clicked side and an arc outwards or inwards", () => {
    const right = offsetCurve(line(0, 0, 100, 0), 10, vec2(50, -30)) as PathCurve;
    expect(right.points[0]?.y).toBeCloseTo(-10);
    const arc: ArcCurve = { kind: "arc", center: vec2(0, 0), radius: 10, startAngle: 0, sweep: 1 };
    expect((offsetCurve(arc, 5, vec2(20, 0)) as ArcCurve).radius).toBe(15);
    expect((offsetCurve(arc, 5, vec2(1, 0)) as ArcCurve).radius).toBe(5);
    expect(offsetCurve(arc, 20, vec2(1, 0))).toBeUndefined();
    expect(distanceToCurve(line(0, 0, 100, 0), vec2(50, 7))).toBeCloseTo(7);
  });
});
