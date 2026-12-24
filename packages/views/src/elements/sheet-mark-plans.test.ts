import { DEFAULT_SCALE_MARKS, NORTH_ARROW, SCALE_BAR, vec2, type Element } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { northArrowPlan, createScaleBarPlan } from "./sheet-mark-plans.ts";

const scope = (north?: number) => {
  const model = modelOf([]);
  return {
    model: { ...model, project: { ...model.project, north } },
    drawPart: () => [],
  };
};
const mark = (kind: string, props: Record<string, unknown>): Element => ({
  id: id(1),
  kind,
  levelId: LEVEL,
  props,
});

describe("north arrow and scale bar (M5B.8)", () => {
  it("turns the needle with the project's north", () => {
    const north = mark(NORTH_ARROW, { position: vec2(0, 0) });
    const tipOf = (turn?: number) => {
      const needle = northArrowPlan.draw(north, scope(turn)).find((p) => p.kind === "fill");
      return needle?.kind === "fill" ? needle.ring[0] : undefined;
    };
    expect(tipOf()?.x).toBeCloseTo(0);
    expect(tipOf()?.y).toBeGreaterThan(0);
    // A quarter turn counter-clockwise points the needle to −x.
    expect(tipOf(Math.PI / 2)?.x).toBeLessThan(0);
  });

  it("lays alternate solid blocks of true length with labels in metres", () => {
    const bar = mark(SCALE_BAR, { position: vec2(100, 0), marks: DEFAULT_SCALE_MARKS });
    const drawn = createScaleBarPlan((m) => String(m).replace(".", ",")).draw(bar, scope());
    const texts = drawn.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    expect(texts).toEqual(["0", "0,5", "1", "2 m"]);
    const fills = drawn.filter((p) => p.kind === "fill");
    expect(fills).toHaveLength(2);
    const xs = drawn.flatMap((p) => (p.kind === "line" ? [p.a.x, p.b.x] : []));
    expect(Math.max(...xs) - Math.min(...xs)).toBe(2000);
  });
});
