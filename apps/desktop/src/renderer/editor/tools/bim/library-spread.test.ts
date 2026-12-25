import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { spreadPositions } from "./library-spread.ts";

describe("spreading plants (M8)", () => {
  it("keeps a single plant on the click", () => {
    expect(spreadPositions(vec2(100, 200), 1, 800, 7)).toEqual([vec2(100, 200)]);
  });

  it("spreads copies evenly around the click, the same for the same seed", () => {
    const centre = vec2(1000, -500);
    const copies = spreadPositions(centre, 12, 600, 42);
    expect(copies).toHaveLength(12);
    expect(spreadPositions(centre, 12, 600, 42)).toEqual(copies);
    expect(spreadPositions(centre, 12, 600, 43)).not.toEqual(copies);
    const reach = 600 * 0.85 * Math.sqrt(12) * 1.15;
    for (const p of copies) expect(Math.hypot(p.x - centre.x, p.y - centre.y)).toBeLessThan(reach);
    // No two plants on top of each other.
    const gaps = copies.flatMap((a, i) =>
      copies.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
    );
    expect(Math.min(...gaps)).toBeGreaterThan(600 * 0.2);
  });
});
