import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { vec2, type Vec2 } from "@grafita/core";
import { area, unionRings } from "../index.ts";
import { layoutWalls } from "./wall-layout.ts";
import type { WallAxis } from "./wall-ends.ts";

const wall = (id: string, a: Vec2, b: Vec2, t = 150): WallAxis => ({
  id,
  start: a,
  end: b,
  left: t / 2,
  right: t / 2,
});

const close = (p: Vec2, x: number, y: number): void => {
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe("wall layout", () => {
  it("squares a free wall", () => {
    const shape = layoutWalls([wall("a", vec2(0, 0), vec2(4000, 0))]).get("a");
    expect(shape?.startJoined).toBe(false);
    expect(shape?.outline).toHaveLength(4);
    expect(area(shape?.outline ?? [])).toBeCloseTo(4000 * 150, 6);
  });

  it("mitres an L corner so the two walls tile it", () => {
    const shapes = layoutWalls([
      wall("a", vec2(0, 0), vec2(4000, 0)),
      wall("b", vec2(0, 0), vec2(0, 3000)),
    ]);
    const a = shapes.get("a");
    expect(a?.startJoined).toBe(true);
    // Start cap of a: outer corner, node, inner corner.
    close(a?.startCap[0] as Vec2, -75, -75);
    close(a?.startCap[2] as Vec2, 75, 75);
    const union = unionRings([...shapes.values()].map((s) => s.outline));
    expect(union).toHaveLength(1);
    const expected = 4075 * 150 + 3075 * 150 - 150 * 150;
    expect(area(union[0]?.[0] ?? [])).toBeCloseTo(expected, 3);
  });

  it("joins three walls at a node with no hole", () => {
    const shapes = layoutWalls([
      wall("e", vec2(0, 0), vec2(2000, 0)),
      wall("w", vec2(0, 0), vec2(-2000, 0)),
      wall("n", vec2(0, 0), vec2(0, 2000)),
    ]);
    const union = unionRings([...shapes.values()].map((s) => s.outline));
    expect(union[0]).toHaveLength(1);
    expect(area(union[0]?.[0] ?? [])).toBeCloseTo(4000 * 150 + 1925 * 150, 3);
  });

  it("cuts a T on the host face and leaves a gap there", () => {
    const shapes = layoutWalls([
      wall("host", vec2(-2000, 0), vec2(2000, 0)),
      wall("branch", vec2(0, 0), vec2(0, 2000), 100),
    ]);
    const branch = shapes.get("branch");
    close(branch?.startCap[0] as Vec2, 50, 75);
    close(branch?.startCap[1] as Vec2, -50, 75);
    expect(branch?.startJoined).toBe(true);
    const host = shapes.get("host");
    expect(host?.leftGaps).toEqual([{ from: 1950, to: 2050 }]);
    expect(host?.rightGaps).toEqual([]);
  });

  it("keeps square ends where walls fold back almost onto each other", () => {
    const shapes = layoutWalls([
      wall("a", vec2(0, 0), vec2(4000, 0)),
      wall("b", vec2(0, 0), vec2(4000, 10)),
    ]);
    const a = shapes.get("a");
    for (const p of a?.startCap ?? []) expect(Math.hypot(p.x, p.y)).toBeLessThan(1000);
  });

  it("joins any L corner without leaving a hole (property)", async () => {
    await fc.assert(
      fc.property(fc.double({ min: 0.3, max: Math.PI - 0.3, noNaN: true }), (angle) => {
        const end = vec2(3000 * Math.cos(angle), 3000 * Math.sin(angle));
        const shapes = layoutWalls([
          wall("a", vec2(0, 0), vec2(3000, 0)),
          wall("b", vec2(0, 0), end),
        ]);
        const union = unionRings([...shapes.values()].map((s) => s.outline));
        expect(union).toHaveLength(1);
        expect(union[0]).toHaveLength(1);
      }),
      { numRuns: 60 },
    );
  });
});
