import { vec2, type ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { snapPoint } from "./snap.ts";

const source = "e" as ElementId;
const line = (ax: number, ay: number, bx: number, by: number): DrawingPrimitive => ({
  kind: "line",
  source,
  a: vec2(ax, ay),
  b: vec2(bx, by),
  style: "detail",
});
const on = { objects: true, ortho: false };
const free = { anchor: undefined, options: on };

describe("snap", () => {
  it("prefers an endpoint, then an intersection, then a midpoint", () => {
    const cross = [line(0, 0, 100, 0), line(50, -50, 50, 50)];
    expect(snapPoint(cross, vec2(2, 3), 5, free)).toMatchObject({
      kind: "endpoint",
      point: vec2(0, 0),
    });
    expect(snapPoint(cross, vec2(52, 1), 5, free)).toMatchObject({
      kind: "intersection",
      point: vec2(50, 0),
    });
    expect(snapPoint([line(0, 0, 100, 0)], vec2(49, 2), 5, free)).toMatchObject({
      kind: "midpoint",
    });
  });

  it("snaps to a circle center and to the perpendicular foot from the anchor", () => {
    const circle: DrawingPrimitive = {
      kind: "arc",
      source,
      center: vec2(0, 0),
      radius: 100,
      startAngle: 0,
      sweep: 2 * Math.PI,
      style: "detail",
    };
    expect(snapPoint([circle], vec2(2, -2), 5, free)).toMatchObject({ kind: "center" });
    const result = snapPoint([line(0, 0, 100, 0)], vec2(31, 2), 5, {
      anchor: vec2(30, 80),
      options: on,
    });
    expect(result).toMatchObject({ kind: "perpendicular", point: vec2(30, 0) });
  });

  it("pulls onto the axis from the anchor, and locks with Orto", () => {
    const pulled = snapPoint([], vec2(300, 4), 5, { anchor: vec2(0, 0), options: on });
    expect(pulled.point).toEqual(vec2(300, 0));
    expect(pulled.guides).toHaveLength(1);
    expect(snapPoint([], vec2(300, 40), 5, { anchor: vec2(0, 0), options: on }).point).toEqual(
      vec2(300, 40),
    );
    const ortho = { objects: false, ortho: true };
    expect(snapPoint([], vec2(300, 40), 5, { anchor: vec2(0, 0), options: ortho }).point).toEqual(
      vec2(300, 0),
    );
    expect(snapPoint([], vec2(30, 400), 5, { anchor: vec2(0, 0), options: ortho }).point).toEqual(
      vec2(0, 400),
    );
  });

  it("aligns with drawn points and pulls the last wall of a U to the first (M5B.14)", () => {
    // An L: (0,0)-(0,3000)-(4000,3000). Drawing down from (4000,3000) then back left at y=0,
    // the end lines up with x=0 where the first wall started.
    const drawn = [line(0, 0, 0, 3000), line(0, 3000, 4000, 3000), line(4000, 3000, 4000, 0)];
    const end = snapPoint(drawn, vec2(30, 6), 10, { anchor: vec2(4000, 0), options: on });
    expect(end.point.y).toBe(0);
    const pulled = snapPoint(drawn.slice(0, 2), vec2(8, 5200), 10, free);
    expect(pulled.point).toEqual(vec2(0, 5200));
    expect(pulled.guides).toHaveLength(1);
    // Moving away lets go.
    expect(snapPoint(drawn.slice(0, 2), vec2(40, 5200), 10, free).point).toEqual(vec2(40, 5200));
    // The horizontal lock and the x alignment together.
    const both = snapPoint([line(0, 0, 0, 3000)], vec2(9, 2900), 10, {
      anchor: vec2(4000, 3000),
      options: on,
    });
    expect(both.point).toEqual(vec2(0, 3000));
  });

  it("pulls onto a wall node from twice the tolerance (M5B.14)", () => {
    const axis: DrawingPrimitive = { ...line(0, 0, 3000, 0), style: "axis" };
    expect(snapPoint([axis], vec2(15, 12), 10, free)).toMatchObject({
      kind: "endpoint",
      point: vec2(0, 0),
    });
  });

  it("locks to the axis within a few degrees on a long line (M5B.14)", () => {
    const long = snapPoint([], vec2(6000, 200), 10, { anchor: vec2(0, 0), options: on });
    expect(long.point).toEqual(vec2(6000, 0));
  });

  it("leaves the cursor alone with everything off", () => {
    const off = { anchor: vec2(0, 0), options: { objects: false, ortho: false } };
    expect(snapPoint([line(0, 0, 100, 0)], vec2(1, 1), 5, off).point).toEqual(vec2(1, 1));
  });
});
