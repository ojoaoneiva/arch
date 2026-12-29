import { describe, expect, it } from "vitest";
import { derivePlan } from "../plan/derive-plan.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { bimPlans } from "./bim-plans.ts";
import { house, houseElements, id, LEVEL, modelOf } from "./house.fixture.ts";
import { GLASS_GAP } from "./opening-parts.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));
const partsOf = (n: number, model = house()) =>
  derivePlan(model, LEVEL, plans).filter((p) => p.source === id(n));

describe("doors and windows with their thickness (M5B.8)", () => {
  it("draws a door with two white jambs and a leaf rectangle", () => {
    const door = partsOf(20);
    const white = door.filter((p) => p.kind === "fill" && p.tone === "paper");
    // two jambs, the leaf; the gap has the floor's tone (M10.2)
    expect(white).toHaveLength(3);
    expect(door.filter((p) => p.kind === "arc")).toHaveLength(1);
  });

  it("draws a window's frame, the glass as two close lines and a mullion between leaves", () => {
    const elements = houseElements().map((e) =>
      e.id === id(21) ? { ...e, props: { ...e.props, operation: "fixed", leaves: 2 } } : e,
    );
    const window = partsOf(21, modelOf(elements));
    const white = window.filter((p) => p.kind === "fill" && p.tone === "paper");
    // gap, two frame ends, one mullion
    expect(white).toHaveLength(4);
    // The wall runs along y (x = 5000): the glass lines are GLASS_GAP apart in x.
    const longLines = window.filter(
      (p) => p.kind === "line" && Math.abs(p.a.y - p.b.y) > 400 && Math.abs(p.a.x - 5000) < 10,
    );
    const xs = longLines.map((p) => (p.kind === "line" ? p.a.x : 0)).sort((a, b) => a - b);
    expect((xs.at(-1) ?? 0) - (xs[0] ?? 0)).toBeCloseTo(GLASS_GAP, 3);
  });
});

describe("a configured window (M5B.17)", () => {
  it("draws a fixed leaf with glass, two sliding leaves on tracks and a mullion between", () => {
    const panels = [
      { operation: "fixed", width: 400 },
      { operation: "sliding" },
      { operation: "sliding" },
    ];
    const elements = houseElements().map((e) =>
      e.id === id(21) ? { ...e, props: { ...e.props, leaves: 3, panels } } : e,
    );
    const window = partsOf(21, modelOf(elements));
    const white = window.filter((p) => p.kind === "fill" && p.tone === "paper");
    // gap, two frame ends, two sliding leaves, one mullion between the groups
    expect(white).toHaveLength(6);
  });
});
