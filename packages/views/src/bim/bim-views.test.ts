import { describe, expect, it } from "vitest";
import { area } from "@grafita/geometry";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { derivePlan } from "../plan/derive-plan.ts";
import { createSolidRegistry, deriveSolids } from "../solids/solids.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { pickElement } from "../picking/pick.ts";
import { segmentsOf } from "../primitives/tessellate.ts";
import { transformPrimitive } from "../primitives/transform-primitive.ts";
import { bimPlans } from "./bim-plans.ts";
import { levelWalls, solidSpans } from "./wall-model.ts";
import { closedRegions } from "./room-region.ts";
import { subtract } from "./wall-plan.ts";
import { house, id, LEVEL } from "./house.fixture.ts";
import { FURNITURE_FAMILIES, defaultParams, resolveParams } from "../furniture/families.ts";
import { furnitureParts } from "../furniture/furniture-plan.ts";

const plans = createPlanRegistry(bimPlans((m2) => `${m2.toFixed(2)} m²`));

describe("building plan", () => {
  it("draws walls, openings, room, slab and furniture", () => {
    const model = house();
    const primitives = derivePlan(model, LEVEL, plans);
    const sources = new Set(primitives.map((p) => p.source));
    for (const n of [10, 11, 12, 13, 20, 21, 30, 31, 32]) expect(sources.has(id(n))).toBe(true);
    const cuts = primitives.filter((p) => p.kind === "fill" && p.tone === "cut");
    // The wall with the door and the one with the window are cut in two.
    expect(cuts).toHaveLength(6);
    const label = primitives.find((p) => p.kind === "text" && p.text.endsWith("m²"));
    expect(label?.kind === "text" && label.text).toBe("18.67 m²");
  });

  it("finds the room region inside the joined walls", () => {
    const model = house();
    const regions = closedRegions(model, LEVEL);
    expect(regions).toHaveLength(1);
    expect(area(regions[0] ?? [])).toBeCloseTo(4850 * 3850, 0);
  });

  it("splits a wall around its openings", () => {
    const info = levelWalls(house(), LEVEL).get(id(10));
    expect(info?.openings[0]?.span).toEqual({ from: 600, to: 1400 });
    expect(solidSpans(info as never)).toEqual([
      { from: -Infinity, to: 600 },
      { from: 1400, to: Infinity },
    ]);
    expect(
      subtract({ from: 0, to: 10 }, [
        { from: 2, to: 4 },
        { from: 20, to: 30 },
      ]),
    ).toEqual([
      { from: 0, to: 2 },
      { from: 4, to: 10 },
    ]);
  });

  it("picks a wall inside its fill and keeps axes invisible", () => {
    const model = house();
    const primitives = derivePlan(model, LEVEL, plans);
    expect(pickElement(primitives, { x: 3000, y: 10 }, 5)).toBe(id(10));
    const axis = primitives.find((p) => p.kind === "line" && p.style === "axis");
    expect(axis && segmentsOf(axis)).toEqual([]);
    const fill = primitives.find((p) => p.kind === "fill");
    const moved = fill && transformPrimitive(fill, { a: 1, b: 0, c: 0, d: 1, e: 5, f: 0 });
    expect(moved?.kind === "fill" && moved.ring[0]?.x).toBe(
      fill?.kind === "fill" && (fill.ring[0]?.x ?? 0) + 5,
    );
  });
});

describe("building solids", () => {
  it("derives meshes for walls, openings (a door leaf, a window pane and frame), slab, furniture", () => {
    const solids = deriveSolids(house(), createSolidRegistry(BIM_SOLIDS));
    const materials = solids.map((s) => s.material).sort();
    expect(materials).toEqual([
      "frame",
      "frame",
      "furniture",
      "glass",
      "slab",
      "wall",
      "wall",
      "wall",
      "wall",
    ]);
    for (const solid of solids) expect(solid.mesh.indices.length).toBeGreaterThan(0);
    const slab = solids.find((s) => s.material === "slab");
    const zs = (slab?.mesh.positions ?? []).filter((_, i) => i % 3 === 2);
    expect(Math.min(...zs)).toBe(-120);
    expect(
      deriveSolids(house(), createSolidRegistry(BIM_SOLIDS), { phases: new Set(["existing"]) }),
    ).toEqual([]);
  });
});

describe("furniture families", () => {
  it("draws the washer's top-loading lid and a three-dimensional body", () => {
    const washer = FURNITURE_FAMILIES.find((family) => family.id === "washing-machine");
    expect(washer).toBeDefined();
    if (washer === undefined) throw new Error("Missing washing machine family");
    const parts = washer.parts(resolveParams(washer, { width: 700, depth: 600, height: 900 }));
    expect(parts[0]?.ring[2]).toEqual({ x: 700, y: 600 });
    expect(parts[0]?.z1).toBe(900);
    expect(parts[1]?.detail).toBe(true);
    expect(parts[1]?.ring.length).toBeGreaterThan(4);
    const defaults = washer.parts({});
    expect(defaults[0]?.ring[2]).toEqual({ x: 650, y: 650 });
    expect(defaults[0]?.z1).toBe(950);
  });

  it("builds every family from its defaults and clamps parameters", () => {
    for (const family of FURNITURE_FAMILIES) {
      expect(family.parts(defaultParams(family)).length).toBeGreaterThan(0);
    }
    const sofa = FURNITURE_FAMILIES.find((f) => f.id === "sofa");
    expect(sofa && resolveParams(sofa, { seats: 40, depth: "x" })).toEqual({
      seats: 6,
      seatWidth: 620,
      depth: 920,
    });
    const props = {
      family: "nope",
      params: {},
      position: { x: 0, y: 0 },
      rotation: 0,
      mirrored: true,
      elevation: 0,
    };
    expect(furnitureParts(props)).toEqual([]);
  });
});
