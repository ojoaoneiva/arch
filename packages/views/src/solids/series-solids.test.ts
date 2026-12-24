import type { LevelId, Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { houseElements, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { derivePlan } from "../plan/derive-plan.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { BIM_SOLIDS } from "./bim-solids.ts";
import { createSolidRegistry, deriveSolids } from "./solids.ts";

const repeated = (model: Model, floors: number): Model => {
  const levels = new Map(model.levels);
  for (let i = 1; i <= floors; i += 1) {
    const id = `00000000-0000-4000-8000-0000000001${String(i).padStart(2, "0")}` as LevelId;
    levels.set(id, {
      id,
      name: `Tipo ${String(i)}`,
      elevation: (i * 3000) as never,
      repeats: LEVEL,
    });
  }
  return { ...model, levels };
};

describe("pavimento tipo in the derived views (M5C.8)", () => {
  it("draws the source's solids again on every repeated level, lifted to its elevation", () => {
    const model = modelOf(houseElements());
    const registry = createSolidRegistry(BIM_SOLIDS);
    const once = deriveSolids(model, registry);
    const series = deriveSolids(repeated(model, 3), registry);
    expect(series).toHaveLength(once.length * 4);
    const top = Math.max(...series.flatMap((s) => s.mesh.positions.filter((_, i) => i % 3 === 2)));
    expect(top).toBeGreaterThanOrEqual(9000);
    expect(new Set(series.map((s) => s.source))).toEqual(new Set(once.map((s) => s.source)));
  });

  it("raises each level by its rank times the gap when the levels are exploded", () => {
    const model = repeated(modelOf(houseElements()), 2);
    const registry = createSolidRegistry(BIM_SOLIDS);
    const topOf = (solids: ReturnType<typeof deriveSolids>) =>
      Math.max(...solids.flatMap((s) => s.mesh.positions.filter((_, i) => i % 3 === 2)));
    const together = topOf(deriveSolids(model, registry));
    expect(topOf(deriveSolids(model, registry, { explode: 5000 }))).toBeCloseTo(together + 10_000);
  });

  it("draws the source's plan on a repeated level", () => {
    const model = repeated(modelOf(houseElements()), 1);
    const dot = {
      kind: "line" as const,
      a: { x: 0, y: 0 },
      b: { x: 1, y: 0 },
      style: "opening" as const,
    };
    const plans = createPlanRegistry([{ kind: "wall", draw: (e) => [{ ...dot, source: e.id }] }]);
    const typical = [...model.levels.values()].find((l) => l.repeats !== undefined);
    if (typical === undefined) throw new Error("no series");
    expect(derivePlan(model, typical.id, plans).length).toBe(
      derivePlan(model, LEVEL, plans).length,
    );
  });
});
