import type { LevelId, Model } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { at, id, modelOf } from "../bim/house.fixture.ts";
import { LEVEL, technicalHouse } from "../testing/view-testing.ts";
import { luminairePlacements } from "./luminaire-placements.ts";

const LAMP = {
  system: "lighting",
  symbol: "spot-round",
  position: { x: 0, y: 0 },
  rotation: 0,
  height: 2600,
  circuit: "",
  note: "",
};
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
  // A line is lit by several lights along it (M11.6): one height for all of them.
  [
    ...new Map(
      luminairePlacements(model(), filter).map((p) => [p.key.split("#")[0], p.at.z]),
    ).values(),
  ].sort((a, b) => a - b);

describe("where the lamps are at night (M7.5)", () => {
  it("lights every luminaire at its height, on each copy of its level, and no outlet", () => {
    expect(heights()).toEqual([300, 300, 3300, 3300]);
  });

  it("keeps to the phases and the levels shown, and follows the exploded gap", () => {
    expect(heights({ phases: new Set(["new"]) })).toEqual([300, 3300]);
    expect(heights({ levels: new Set([UPPER]) })).toEqual([3300, 3300]);
    expect(heights({ explode: 1000, levels: new Set([UPPER]) })).toEqual([4300, 4300]);
  });

  it("points by the tilt and the turn, spreads a line's lumens, and leaves out what is off", () => {
    const lamp = (props: object) =>
      luminairePlacements(modelOf([at(1, "device", { ...LAMP, ...props })]));
    expect(lamp({})[0]?.toward.z).toBe(-1);
    const [level] = lamp({ rotation: Math.PI / 2, light: { tilt: 90 } });
    expect(level?.toward.y).toBeCloseTo(1);
    const strip = lamp({ symbol: "led-strip", length: 2800 });
    expect(strip).toHaveLength(4);
    expect(strip.reduce((sum, p) => sum + p.light.lumens, 0)).toBeCloseTo(2.8 * 500);
    expect(lamp({ light: { switch: "off" } })).toEqual([]);
  });
});
