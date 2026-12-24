import { vec2, type ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import {
  createDimensionPlan,
  dimensionPrimitives,
  formatLength,
  hatchPlan,
} from "./annotation-plans.ts";

describe("dimension chain", () => {
  it("draws a line, extension lines, ticks and one length per span", () => {
    const source = "d" as ElementId;
    const prims = dimensionPrimitives(source, {
      points: [vec2(0, 0), vec2(1200, 0), vec2(3000, 0)],
      offset: 500,
      textHeight: 100,
    });
    const texts = prims.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    expect(texts).toEqual(["1.20", "1.80"]);
    const mm = dimensionPrimitives(
      source,
      { points: [vec2(0, 0), vec2(1200, 0)], offset: 1, textHeight: 1 },
      formatLength,
    );
    expect(mm.flatMap((p) => (p.kind === "text" ? [p.text] : []))).toEqual(["1200"]);
    const plan = createDimensionPlan((v) => `${String(v / 10)} cm`);
    const element = {
      id: source,
      kind: "dimension",
      levelId: "l",
      props: { points: [vec2(0, 0), vec2(500, 0)], offset: 1, textHeight: 1 },
    };
    expect(
      plan
        .draw(element as never, undefined as never)
        .some((p) => p.kind === "text" && p.text === "50 cm"),
    ).toBe(true);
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

describe("hatch", () => {
  it("fills a solid region with one surface fill", () => {
    const element = {
      id: "h" as ElementId,
      kind: "hatch",
      levelId: "l" as never,
      props: {
        boundary: [vec2(0, 0), vec2(100, 0), vec2(100, 100)],
        pattern: "solid",
        angle: 0,
        spacing: 100,
      },
    };
    const prims = hatchPlan.draw(element, { model: undefined as never, drawPart: () => [] });
    expect(prims).toHaveLength(1);
    expect(prims[0]?.kind === "fill" && prims[0].tone).toBe("surface");
  });
});
