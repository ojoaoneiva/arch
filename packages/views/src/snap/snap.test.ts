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

  it("leaves the cursor alone with everything off", () => {
    const off = { anchor: vec2(0, 0), options: { objects: false, ortho: false } };
    expect(snapPoint([line(0, 0, 100, 0)], vec2(1, 1), 5, off).point).toEqual(vec2(1, 1));
  });
});
