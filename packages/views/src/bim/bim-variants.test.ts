import { CEILING, DEFAULT_DOOR, DEFAULT_WINDOW, FLOOR, vec2, type Element } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { derivePlan, scopeAt } from "../plan/derive-plan.ts";
import { bimPlans } from "./bim-plans.ts";
import { houseElements, id, LEVEL, modelOf } from "./house.fixture.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));
const RING = [vec2(0, 0), vec2(5000, 0), vec2(5000, 4000), vec2(0, 4000)];

const replace = (n: number, patch: Partial<Element>): Element[] =>
  houseElements().map((e) => (e.id === id(n) ? { ...e, ...patch } : e));

const drawnBy = (elements: readonly Element[], n: number) =>
  derivePlan(modelOf(elements), LEVEL, plans).filter((p) => p.source === id(n));

const door = (props: object): Element[] =>
  replace(20, { props: { ...DEFAULT_DOOR, hostId: id(10), position: 1000, ...props } });
const window = (props: object): Element[] =>
  replace(21, { props: { ...DEFAULT_WINDOW, hostId: id(11), position: 2000, ...props } });

describe("opening symbols", () => {
  it("draws each door operation", () => {
    const counts = ["single", "double", "sliding", "pivot", "opening"].map(
      (operation) => drawnBy(door({ operation }), 20).length,
    );
    expect(counts[1]).toBeGreaterThan(counts[0] ?? 0);
    expect(counts[4]).toBeLessThan(counts[0] ?? 0);
    expect(drawnBy(door({ hinge: "end", side: "right" }), 20).length).toBe(counts[0]);
  });

  it("draws each window operation", () => {
    const counts = ["fixed", "casement", "sliding", "awning", "pivot"].map(
      (operation) => drawnBy(window({ operation, leaves: 3 }), 21).length,
    );
    expect(counts[1]).toBeGreaterThan(counts[0] ?? 0);
    expect(counts[3]).toBe(counts[0]);
  });

  it("draws nothing for an opening whose wall is gone", () => {
    const model = modelOf(houseElements());
    const orphan = { ...door({ hostId: id(77) })[4], id: id(78) } as Element;
    expect(plans.draw(orphan, scopeAt(model, plans, 0))).toEqual([]);
  });
});

describe("rooms and surfaces", () => {
  it("labels a numbered room and leaves out the fill outside walls", () => {
    const numbered = replace(30, { props: { seed: vec2(2500, 2000), name: "Sala", number: "01" } });
    const texts = drawnBy(numbered, 30).filter((p) => p.kind === "text");
    expect(texts[0]?.kind === "text" && texts[0].text).toBe("01 SALA");
    const outside = replace(30, { props: { seed: vec2(9000, 9000), name: "Fora", number: "" } });
    expect(drawnBy(outside, 30).map((p) => p.kind)).toEqual(["text"]);
  });

  it("fills floors and outlines ceilings", () => {
    const surfaces = [
      ...houseElements(),
      {
        id: id(40),
        kind: FLOOR,
        levelId: LEVEL,
        props: { boundary: RING, thickness: 20, offset: 20 },
      },
      {
        id: id(41),
        kind: CEILING,
        levelId: LEVEL,
        props: { boundary: RING, thickness: 15, offset: 2600 },
      },
    ];
    expect(drawnBy(surfaces, 40).some((p) => p.kind === "fill")).toBe(true);
    expect(drawnBy(surfaces, 41).every((p) => p.kind === "line")).toBe(true);
  });
});

describe("renovation phases", () => {
  it("draws demolished walls without cut fills and hides filtered phases", () => {
    const demolished = replace(12, { phase: "demolished" });
    const model = modelOf(demolished);
    const wall = derivePlan(model, LEVEL, plans).filter((p) => p.source === id(12));
    expect(wall.some((p) => p.kind === "fill")).toBe(false);
    expect(wall.some((p) => p.style === "demolished")).toBe(true);
    const proposed = derivePlan(model, LEVEL, plans, { phases: new Set(["existing", "new"]) });
    expect(proposed.some((p) => p.source === id(12))).toBe(false);
  });
});
