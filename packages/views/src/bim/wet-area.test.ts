import { describe, expect, it } from "vitest";
import { ROOM, vec2, type Element, type LevelId, type RoomProps } from "@grafita/core";
import { derivePlan } from "../plan/derive-plan.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { bimPlans } from "./bim-plans.ts";
import { FINISH_MATERIALS } from "./finish-materials.ts";
import { floorPattern } from "./floor-pattern.ts";
import { houseElements, id, LEVEL, modelOf } from "./house.fixture.ts";
import { isWetArea, isWetName } from "./wet-area.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));
const TILE = FINISH_MATERIALS.find((m) => m.pattern.kind === "tile")?.id;

const joints = (props: Partial<RoomProps>, level: LevelId = LEVEL): number => {
  const elements = houseElements().map((e: Element) =>
    e.kind === ROOM ? { ...e, props: { ...e.props, floorMaterial: TILE, ...props } } : e,
  );
  return derivePlan(modelOf(elements), level, plans).filter(
    (p) => p.source === id(30) && p.style === "floor",
  ).length;
};

describe("wet areas (M10.3)", () => {
  it.each(["Banho", "BANHO SUÍTE", "Lavabo", "Cozinha", "Área de Serviço", "Baño", "Bathroom 2"])(
    "reads %s as a wet area",
    (name) => {
      expect(isWetName(name)).toBe(true);
    },
  );

  it.each(["Suíte", "Sala", "Varanda", "Banhado", "Hall"])("reads %s as dry", (name) => {
    expect(isWetName(name)).toBe(false);
  });

  it("lets the room's own mark win over its name", () => {
    expect(isWetArea({ name: "Banho", wetArea: false })).toBe(false);
    expect(isWetArea({ name: "Varanda", wetArea: true })).toBe(true);
  });

  it("draws tiles in wet rooms only", () => {
    expect(joints({ name: "Suíte" })).toBe(0);
    expect(joints({ name: "Banho" })).toBeGreaterThan(0);
    expect(joints({ name: "Suíte", wetArea: true })).toBeGreaterThan(0);
  });

  it("starts the grid at the origin the room keeps", () => {
    const square = [vec2(0, 0), vec2(1000, 0), vec2(1000, 1000), vec2(0, 1000)];
    const xs = floorPattern(square, { kind: "tile", size: 600 }, vec2(250, 0))
      .filter(([a, b]) => Math.abs(a.x - b.x) < 1e-6)
      .map(([a]) => Math.round(a.x));
    expect(new Set(xs)).toEqual(new Set([250, 850]));
  });
});

describe("a door's gap (M10.2)", () => {
  it("has the floor's tone, and a window's stays white", () => {
    const drawn = derivePlan(modelOf(houseElements()), LEVEL, plans);
    const tones = (n: number) =>
      drawn.flatMap((p) => (p.kind === "fill" && p.source === id(n) ? [p.tone] : []));
    expect(tones(20)[0]).toBe("room");
    expect(tones(21)[0]).toBe("paper");
  });
});
