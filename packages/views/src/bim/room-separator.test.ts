import { vec2, type Element } from "@grafita/core";
import { area } from "@grafita/geometry";
import { describe, expect, it } from "vitest";
import { derivePlan } from "../plan/derive-plan.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { bimPlans } from "./bim-plans.ts";
import { at, houseElements, id, LEVEL, modelOf } from "./house.fixture.ts";
import { closedRegions, roomRegion, separatorSliver } from "./room-region.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));
const separated = () =>
  modelOf([
    ...houseElements(),
    at(40, "room-separator", { start: vec2(3000, 75), end: vec2(3000, 3925) }),
    at(41, "room", { seed: vec2(4000, 2000), name: "Cozinha", number: "" }),
  ]);

describe("room separator (M5B.9)", () => {
  it("splits one space into two rooms where no wall stands", () => {
    const model = separated();
    const regions = closedRegions(model, LEVEL);
    expect(regions).toHaveLength(2);
    const living = roomRegion(model, model.elements.get(id(30)) as Element);
    const kitchen = roomRegion(model, model.elements.get(id(41)) as Element);
    expect(living).not.toBe(kitchen);
    // The living room runs from the wall face at 75 to the separator at 3000, less 1 mm.
    expect(area(living ?? []) / 1e6).toBeCloseTo((2924 * 3850) / 1e6, 2);
  });

  it("is hidden in the plan unless separators are shown", () => {
    const model = separated();
    const hidden = derivePlan(model, LEVEL, plans).filter((p) => p.source === id(40));
    expect(hidden).toHaveLength(0);
    const shown = derivePlan(model, LEVEL, plans, { separators: true });
    expect(shown.filter((p) => p.source === id(40))).toEqual([
      expect.objectContaining({ kind: "line", style: "guide" }),
    ]);
  });

  it("ignores a separator of no length", () => {
    expect(separatorSliver({ start: vec2(1, 1), end: vec2(1, 1) })).toBeUndefined();
  });

  it("writes the room's name where its label was moved", () => {
    const elements = houseElements().map((e) =>
      e.id === id(30) ? { ...e, props: { ...e.props, label: vec2(1000, 1000) } } : e,
    );
    const texts = derivePlan(modelOf(elements), LEVEL, plans).filter(
      (p) => p.kind === "text" && p.source === id(30),
    );
    expect(texts.every((p) => p.kind === "text" && Math.abs(p.position.x - 1000) < 1)).toBe(true);
  });
});
