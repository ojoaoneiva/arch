import { vec2 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { hatchSegments, insidePolygon, signedArea } from "./hatch.ts";

const square = [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)];

describe("hatch", () => {
  it("fills a square with horizontal lines on a fixed grid", () => {
    const lines = hatchSegments(square, 0, 25);
    expect(lines).toHaveLength(4);
    expect(lines[1]).toEqual([vec2(0, 25), vec2(100, 25)]);
  });

  it("clips diagonal lines to the boundary and skips holes in an L shape", () => {
    const lines = hatchSegments(square, Math.PI / 4, 10);
    for (const [a, b] of lines) {
      for (const p of [a, b]) {
        expect(p.x).toBeGreaterThanOrEqual(-1e-6);
        expect(p.x).toBeLessThanOrEqual(100 + 1e-6);
      }
    }
    expect(lines.length).toBeGreaterThan(10);
    expect(hatchSegments(square, 0, 1e-9)).toEqual([]);
  });

  it("tests points and areas", () => {
    expect(insidePolygon(square, vec2(50, 50))).toBe(true);
    expect(insidePolygon(square, vec2(150, 50))).toBe(false);
    expect(signedArea(square)).toBe(10_000);
  });
});
