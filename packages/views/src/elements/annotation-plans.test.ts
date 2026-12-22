import { vec2, type ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { dimensionPrimitives, formatLength } from "./annotation-plans.ts";

describe("dimension chain", () => {
  it("draws a line, extension lines, ticks and one length per span", () => {
    const source = "d" as ElementId;
    const prims = dimensionPrimitives(source, {
      points: [vec2(0, 0), vec2(1200, 0), vec2(3000, 0)],
      offset: 500,
      textHeight: 100,
    });
    const texts = prims.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    expect(texts).toEqual(["1200", "1800"]);
    expect(prims.filter((p) => p.kind === "line")).toHaveLength(1 + 3 * 2);
    const text = prims.find((p) => p.kind === "text");
    expect(text?.kind === "text" && text.position.y).toBeGreaterThan(500);
    expect(formatLength(1199.6)).toBe("1200");
  });

  it("keeps text readable on a chain drawn right to left", () => {
    const prims = dimensionPrimitives("d" as ElementId, {
      points: [vec2(1000, 0), vec2(0, 0)],
      offset: 100,
      textHeight: 100,
    });
    const text = prims.find((p) => p.kind === "text");
    expect(text?.kind === "text" && Math.cos(text.rotation)).toBeGreaterThan(0);
    expect(
      dimensionPrimitives("d" as ElementId, {
        points: [vec2(1, 1), vec2(1, 1)],
        offset: 1,
        textHeight: 1,
      }),
    ).toEqual([]);
  });
});
