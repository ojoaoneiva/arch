import { vec2, type Element } from "@grafita/core";
import { area } from "@grafita/geometry";
import { describe, expect, it } from "vitest";
import { id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { createSolidRegistry, deriveSolids } from "../solids/solids.ts";
import { setbackRing } from "./setback.ts";
import { createTerrainPlan } from "./terrain-model.ts";

const lot = [vec2(0, 0), vec2(10_000, 0), vec2(10_000, 20_000), vec2(0, 20_000)];
const terrain = (points: readonly { x: number; y: number; z: number }[], setback = 0): Element => ({
  id: id(1),
  kind: "terrain",
  levelId: LEVEL,
  props: { boundary: lot, points, interval: 500, setback },
});
const plan = createTerrainPlan((mm) => (mm / 1000).toFixed(2));
const scope = { model: modelOf([]), drawPart: () => [] };

describe("terrain", () => {
  it("draws the lot, its setback, the contours and each spot with its height", () => {
    const spots = [
      { x: 0, y: 0, z: 0 },
      { x: 10_000, y: 20_000, z: 3000 },
      { x: 5000, y: 10_000, z: 1500 },
    ];
    const prims = plan.draw(terrain(spots, 1500), scope);
    const lines = prims.filter((p) => p.kind === "line");
    expect(lines.filter((p) => p.style === "beyond")).toHaveLength(4);
    expect(lines.some((p) => p.style === "hatch")).toBe(true);
    expect(lines.some((p) => p.style === "detail")).toBe(true);
    const texts = prims.flatMap((p) => (p.kind === "text" ? [p.text] : []));
    expect(texts).toEqual(["0.00", "3.00", "1.50"]);
    expect(plan.draw(terrain([]), scope).filter((p) => p.kind === "line")).toHaveLength(4);
  });

  it("puts the setback inside the lot whichever way it was drawn", () => {
    const inside = area(setbackRing(lot, 1000));
    expect(inside).toBeCloseTo(8000 * 18_000, 0);
    expect(area(setbackRing([...lot].reverse(), 1000))).toBeCloseTo(inside, 0);
  });

  it("builds the surface as one terrain solid", () => {
    const solids = deriveSolids(
      modelOf([terrain([{ x: 5000, y: 5000, z: 800 }])]),
      createSolidRegistry(BIM_SOLIDS),
    );
    expect(solids).toHaveLength(1);
    const flat = {
      ...terrain([]),
      props: {
        boundary: [vec2(0, 0), vec2(1, 0), vec2(2, 0)],
        points: [],
        interval: 500,
        setback: 0,
      },
    };
    expect(createSolidRegistry(BIM_SOLIDS).solids(flat, modelOf([]))).toEqual([]);
    expect(solids[0]?.material).toBe("terrain");
    expect(solids[0]?.finish).toBeUndefined();
  });

  it("covers the surface with a library ground cover when one is chosen (M9)", () => {
    const covered = { ...terrain([]), props: { ...terrain([]).props, cover: "lawn-bermuda" } };
    const [solid] = createSolidRegistry(BIM_SOLIDS).solids(covered, modelOf([]));
    expect(solid?.material).toBe("terrain");
    expect(solid?.finish?.texture).toBe("lawn-bermuda");
    expect(solid?.color?.[1]).toBeGreaterThan(solid?.color?.[0] ?? 1);
  });
});
