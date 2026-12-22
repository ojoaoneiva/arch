import { describe, expect, it } from "vitest";
import { TOLERANCE_MM, degToRad, nearlyEqual } from "./units.ts";
import {
  add2,
  add3,
  cross3,
  dot3,
  equals2,
  equals3,
  length2,
  length3,
  scale3,
  sub2,
  sub3,
  vec2,
  vec3,
} from "./vector.ts";
import { isUuid, newElementId, newLevelId, newProjectId } from "./ids.ts";

describe("units and tolerance", () => {
  it("treats differences within the tolerance as equal", () => {
    expect(nearlyEqual(100, 100 + TOLERANCE_MM)).toBe(true);
    expect(nearlyEqual(100, 100 + TOLERANCE_MM * 2)).toBe(false);
  });
  it("converts degrees to radians", () => {
    expect(degToRad(180)).toBeCloseTo(Math.PI);
  });
});

describe("vectors", () => {
  it("does 3D arithmetic", () => {
    const a = vec3(1, 2, 3);
    const b = vec3(4, 5, 6);
    expect(add3(a, b)).toEqual(vec3(5, 7, 9));
    expect(sub3(b, a)).toEqual(vec3(3, 3, 3));
    expect(scale3(a, 2)).toEqual(vec3(2, 4, 6));
    expect(dot3(a, b)).toBe(32);
    expect(cross3(vec3(1, 0, 0), vec3(0, 1, 0))).toEqual(vec3(0, 0, 1));
    expect(length3(vec3(2, 3, 6))).toBe(7);
    expect(equals3(a, vec3(1.005, 2, 3))).toBe(true);
    expect(equals3(a, vec3(1.1, 2, 3))).toBe(false);
  });
  it("does 2D arithmetic", () => {
    expect(add2(vec2(1, 2), vec2(3, 4))).toEqual(vec2(4, 6));
    expect(sub2(vec2(3, 4), vec2(1, 2))).toEqual(vec2(2, 2));
    expect(length2(vec2(3, 4))).toBe(5);
    expect(equals2(vec2(0, 0), vec2(0.009, 0))).toBe(true);
  });
});

describe("ids", () => {
  it("creates unique UUIDs", () => {
    const ids = new Set([newProjectId(), newLevelId(), newElementId(), newElementId()]);
    expect(ids.size).toBe(4);
    for (const id of ids) expect(isUuid(id)).toBe(true);
  });
});
