import { describe, expect, it } from "vitest";
import type { LevelId, Model } from "@grafita/core";
import { house } from "../bim/house.fixture.ts";
import type { DrawingPrimitive, TextPrimitive } from "../primitives/primitives.ts";
import { levelDimensions } from "./level-dimensions.ts";
import type { ViewFormat } from "./view-format.ts";

const format = { decimal: (v: number, d: number) => v.toFixed(d) } as unknown as ViewFormat;

const box = (top: number): DrawingPrimitive[] => [
  {
    kind: "line",
    source: "x" as never,
    a: { x: 0, y: 0 },
    b: { x: 5000, y: top },
    style: "detail",
  },
];

const texts = (drawn: readonly DrawingPrimitive[]): string[] =>
  drawn.filter((p): p is TextPrimitive => p.kind === "text").map((t) => t.text);

const withUpper = (model: Model): Model => {
  const levels = new Map(model.levels);
  const upper = "00000000-0000-4000-8000-0000000000f2" as LevelId;
  levels.set(upper, { id: upper, name: "Superior", elevation: 2950 } as never);
  return { ...model, levels };
};

describe("vertical dimensions of a section (M5C.14)", () => {
  it("measures each storey and, outside, the whole height, on both sides of the building", () => {
    const drawn = levelDimensions(withUpper(house()), box(5900), format);
    expect(texts(drawn)).toEqual(["2.95", "2.95", "5.90", "2.95", "2.95", "5.90"]);
    const xs = drawn.flatMap((p) => (p.kind === "line" ? [p.a.x, p.b.x] : []));
    expect(xs.every((x) => x > 5000 || x < 0)).toBe(true);
    expect(xs.some((x) => x > 5000) && xs.some((x) => x < 0)).toBe(true);
  });

  it("a single storey has one dimension and no total", () => {
    expect(texts(levelDimensions(house(), box(2800), format))).toEqual(["2.80", "2.80"]);
  });
});
