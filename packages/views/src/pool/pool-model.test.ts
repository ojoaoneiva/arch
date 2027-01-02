import { describe, expect, it } from "vitest";
import { POOL_DEFAULTS, vec2, WATER_LOOKS, type Element } from "@grafita/core";
import { area } from "@grafita/geometry";
import { FINISH_MATERIALS } from "../bim/finish-materials.ts";
import { id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { quantities } from "../schedules/quantities.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { createSolidRegistry, deriveSolids, type Solid } from "../solids/solids.ts";
import { poolPlan } from "./pool-model.ts";

const rect = (x: number, y: number, w: number, h: number) => [
  vec2(x, y),
  vec2(x + w, y),
  vec2(x + w, y + h),
  vec2(x, y + h),
];
const pool = (props: object = {}): Element => ({
  id: id(901),
  kind: "pool",
  levelId: LEVEL,
  props: { ...POOL_DEFAULTS, boundary: rect(2000, 2000, 6000, 3000), ...props },
});
const ground: Element = {
  id: id(902),
  kind: "terrain",
  levelId: LEVEL,
  props: { boundary: rect(0, 0, 20_000, 10_000), points: [], interval: 500, setback: 0 },
};
const deck: Element = {
  id: id(903),
  kind: "slab",
  levelId: LEVEL,
  props: { boundary: rect(0, 0, 10_000, 8_000), thickness: 120, offset: 0 },
};

const registry = createSolidRegistry(BIM_SOLIDS);
const solidsOf = (elements: readonly Element[], source: Element): readonly Solid[] =>
  deriveSolids(modelOf(elements), registry).filter((s) => s.source === source.id);

/** The area of the faces that look up. */
const seenFromAbove = ({ mesh: { positions: p, indices } }: Solid): number => {
  let sum = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => {
      const i = (indices[t + k] ?? 0) * 3;
      return vec2(p[i] ?? 0, p[i + 1] ?? 0);
    }) as [ReturnType<typeof vec2>, ReturnType<typeof vec2>, ReturnType<typeof vec2>];
    sum += Math.max(0, (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) / 2;
  }
  return sum;
};
/** With its coping of 300 mm all around. */
const OPENING = 6600 * 3600;

describe("pool", () => {
  it("is a basin, its coping and a flat face of water below the rim", () => {
    const solids = solidsOf([pool()], pool());
    expect(solids.map((s) => s.material)).toEqual(["structure", "slab", "water"]);
    const water = solids[2];
    expect(water?.water?.depth).toBe(1300);
    expect(area(water?.water?.opening ?? [])).toBeCloseTo(OPENING, 0);
    expect(seenFromAbove(water as Solid)).toBeCloseTo(6000 * 3000, 0);
    expect(water?.mesh.positions.filter((_, i) => i % 3 === 2)).toEqual([-100, -100, -100, -100]);
  });

  it("has no water when empty and no coping when its width is 0", () => {
    const solids = solidsOf([pool({ waterLevel: 1400, coping: 0 })], pool());
    expect(solids.map((s) => s.material)).toEqual(["structure"]);
  });

  it("opens the ground and the slab around it, whichever way it was drawn", () => {
    for (const boundary of [rect(2000, 2000, 6000, 3000), rect(2000, 2000, 6000, 3000).reverse()]) {
      const elements = [pool({ boundary }), ground, deck];
      const [lawn] = solidsOf(elements, ground);
      const [slab] = solidsOf(elements, deck);
      expect(seenFromAbove(lawn as Solid)).toBeCloseTo(200e6 - OPENING, -1);
      expect(seenFromAbove(slab as Solid)).toBeCloseTo(80e6 - OPENING, -1);
    }
  });

  it("leaves alone what is above or below it", () => {
    const roof = pool({ offset: 6000 });
    const [lawn] = solidsOf([roof, ground], ground);
    expect(seenFromAbove(lawn as Solid)).toBeCloseTo(200e6, -1);
  });

  it("draws water and its two edges in plan", () => {
    const drawn = poolPlan.draw(pool(), { model: modelOf([pool()]), drawPart: () => [] });
    expect(drawn.filter((p) => p.kind === "fill")).toHaveLength(1);
    expect(drawn.filter((p) => p.kind === "line")).toHaveLength(8);
  });

  it("counts water, lining and coping", () => {
    const rows = new Map(
      quantities(modelOf([pool()])).rows.map(([name, value]) => [JSON.stringify(name), value]),
    );
    const of = (key: string) =>
      [...rows].find(([name]) => name.includes(`schedule.item.${key}`))?.[1];
    expect(of("waterArea")).toBe(18);
    expect(of("waterVolume")).toBe(23.4);
    expect(of("poolLining")).toBe(43.2);
    expect(of("coping")).toBe(18);
  });

  it("takes its lining and coping from the catalog, and dark tiles under a mirror", () => {
    const [finish] = FINISH_MATERIALS;
    const lined = pool({ lining: finish?.id, copingMaterial: finish?.id });
    const [shell, coping] = solidsOf([lined], lined);
    expect(shell?.color).toEqual(finish?.color);
    expect(shell?.finish).toBeDefined();
    expect(coping?.color).toEqual(finish?.color);
    const light = (made: Element): number =>
      solidsOf([made], made)[0]?.color?.reduce((sum, c) => sum + c, 0) ?? 0;
    expect(light(pool({ water: { ...WATER_LOOKS.mirror, preset: "mirror" } }))).toBeLessThan(
      light(pool()) / 2,
    );
  });

  it("draws only its edge in plan when empty and without a coping", () => {
    const bare = pool({ waterLevel: 1400, coping: 0 });
    const drawn = poolPlan.draw(bare, { model: modelOf([bare]), drawPart: () => [] });
    expect(drawn.map((p) => p.kind)).toEqual(["line", "line", "line", "line"]);
  });
});
