import type { Element, WallLayer } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { derivePlan } from "../plan/derive-plan.ts";
import { bimPlans } from "./bim-plans.ts";
import { houseElements, id, LEVEL, modelOf } from "./house.fixture.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));

const withLayers = (layers: readonly WallLayer[]): Element[] =>
  houseElements().map((e) => (e.id === id(10) ? { ...e, props: { ...e.props, layers } } : e));

const drawn = (elements: readonly Element[]) =>
  derivePlan(modelOf(elements), LEVEL, plans).filter((p) => p.source === id(10));

describe("a wall drawn layer by layer (M5B.17)", () => {
  it("keeps one solid poché while no layer has a fill", () => {
    const plain = drawn(houseElements());
    expect(plain.filter((p) => p.kind === "fill")).toHaveLength(2);
    expect(plain.filter((p) => p.kind === "line" && p.style === "hatch")).toHaveLength(0);
  });

  it("fills each layer as it says and marks the joints", () => {
    const layers: WallLayer[] = [
      { material: "plaster", thickness: 20, fill: "dots" },
      { material: "masonry", thickness: 90, fill: "solid", role: "core" },
      { material: "insulation", thickness: 40, fill: "hatch" },
    ];
    const out = drawn(withLayers(layers));
    // The core, solid, in the two stretches either side of the door.
    expect(out.filter((p) => p.kind === "fill" && p.tone === "cut")).toHaveLength(2);
    expect(out.filter((p) => p.kind === "line" && p.style === "hatch").length).toBeGreaterThan(20);
    // Two joints in each stretch.
    const joints = out.filter((p) => p.kind === "line" && p.style === "detail");
    expect(joints.length).toBeGreaterThanOrEqual(4);
  });

  it("draws nothing in a layer filled with none", () => {
    const out = drawn(withLayers([{ material: "generic", thickness: 150, fill: "none" }]));
    expect(out.filter((p) => p.kind === "fill")).toHaveLength(0);
  });
});
