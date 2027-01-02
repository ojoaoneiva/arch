import { describe, expect, it } from "vitest";
import { vec2, WATER_LOOKS, type ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import { groundDisc, groundPlan } from "./ground-plan.ts";

const opening = [vec2(0, 0), vec2(4000, 0), vec2(4000, 2000), vec2(0, 2000)];
const pool = "pool" as ElementId;
const block = (source: string, z0: number): Solid => ({
  source: source as ElementId,
  material: "structure",
  mesh: box({ x: 0, y: 0 }, { x: 1000, y: 1000, z0, z1: z0 + 500 }),
});

describe("ground around the model", () => {
  it("lies under the building, not under the pool, and opens over it", () => {
    const water = { ...block("pool", -500), water: { ...WATER_LOOKS.blue, depth: 1400, opening } };
    const plan = groundPlan([
      block("slab", -120),
      block("pool", -1600),
      { ...water, source: pool },
    ]);
    expect(plan).toEqual({ height: -150, openings: [opening] });
  });

  it("covers the disc but for the opening", () => {
    const { points, triangles } = groundDisc(100_000, [opening]);
    let area = 0;
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => points[triangles[i + k] ?? 0] ?? vec2(0, 0)) as [
        ReturnType<typeof vec2>,
        ReturnType<typeof vec2>,
        ReturnType<typeof vec2>,
      ];
      area += Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
    }
    const disc = (96 / 2) * 100_000 ** 2 * Math.sin((2 * Math.PI) / 96);
    expect(area / (disc - 8e6)).toBeCloseTo(1, 6);
  });

  it("lies just under zero when there is nothing but a pool, or nothing at all", () => {
    const water = { ...block("pool", -500), water: { ...WATER_LOOKS.blue, depth: 1400, opening } };
    expect(groundPlan([])).toEqual({ height: -30, openings: [] });
    expect(groundPlan([water])).toEqual({ height: -30, openings: [opening] });
  });
});
