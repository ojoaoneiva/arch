import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { alongAxis, distanceToRay, onPlane } from "./ray-geometry.ts";

const DOWN = { x: 0, y: 0, z: -1 };
const coordinate = fc.integer({ min: -20_000, max: 20_000 });
const point = fc.record({ x: coordinate, y: coordinate, z: coordinate });

const rayTo = (origin: { x: number; y: number; z: number }, at: typeof origin) => {
  const d = { x: at.x - origin.x, y: at.y - origin.y, z: at.z - origin.z };
  const l = Math.hypot(d.x, d.y, d.z);
  return { origin, direction: { x: d.x / l, y: d.y / l, z: d.z / l } };
};

describe("the ray in space (M10.8)", () => {
  it("meets the horizontal plane, or says it looks along it or away", () => {
    expect(onPlane({ origin: { x: 5, y: 7, z: 100 }, direction: DOWN }, 40)).toEqual({
      x: 5,
      y: 7,
    });
    expect(onPlane({ origin: { x: 0, y: 0, z: 1 }, direction: { x: 1, y: 0, z: 0 } }, 0)).toBe(
      undefined,
    );
    expect(onPlane({ origin: { x: 0, y: 0, z: 1 }, direction: DOWN }, 5)).toBe(undefined);
  });

  it("finds the place on an axis the pointer aims at", async () => {
    await fc.assert(
      fc.property(point, point, fc.integer({ min: -9000, max: 9000 }), (base, eye, t) => {
        const target = { ...base, z: base.z + t };
        // Looking along the axis itself says nothing.
        fc.pre(Math.hypot(eye.x - base.x, eye.y - base.y) > 500);
        const ray = rayTo(eye, target);
        expect(alongAxis(ray, base, { x: 0, y: 0, z: 1 })).toBeCloseTo(t, 1);
        expect(distanceToRay(ray, target)).toBeCloseTo(0, 3);
      }),
    );
  });

  it("gives no place on an axis seen end on", () => {
    expect(
      alongAxis(
        { origin: { x: 0, y: 0, z: 9 }, direction: DOWN },
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 1 },
      ),
    ).toBe(undefined);
  });
});
