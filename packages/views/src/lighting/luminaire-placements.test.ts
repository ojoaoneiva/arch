import type { LevelId, Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { id } from "../bim/house.fixture.ts";
import { LEVEL, technicalHouse } from "../testing/view-testing.ts";
import { luminairePlacements } from "./luminaire-placements.ts";

const UPPER = "00000000-0000-4000-8000-000000000002" as LevelId;

/** The technical house with its level repeated 3 m above, and one lamp to be demolished. */
const model = (): Model => {
  const base = technicalHouse();
  const ground = base.levels.get(LEVEL);
  const lamp = base.elements.get(id(43));
  if (ground === undefined || lamp === undefined) throw new Error("fixture");
  return {
    ...base,
    levels: new Map(base.levels).set(UPPER, {
      ...ground,
      id: UPPER,
      elevation: 3000 as never,
      repeats: LEVEL,
    }),
    elements: new Map(base.elements).set(lamp.id, { ...lamp, phase: "demolished" }),
  };
};
const heights = (filter?: Parameters<typeof luminairePlacements>[1]): number[] =>
  luminairePlacements(model(), filter)
    .map((p) => p.z)
    .sort((a, b) => a - b);

describe("where the lamps are at night (M7.5)", () => {
  it("lights every luminaire at its height, on each copy of its level, and no outlet", () => {
    expect(heights()).toEqual([300, 300, 3300, 3300]);
  });

  it("keeps to the phases and the levels shown, and follows the exploded gap", () => {
    expect(heights({ phases: new Set(["new"]) })).toEqual([300, 3300]);
    expect(heights({ levels: new Set([UPPER]) })).toEqual([3300, 3300]);
    expect(heights({ explode: 1000, levels: new Set([UPPER]) })).toEqual([4300, 4300]);
  });
});
