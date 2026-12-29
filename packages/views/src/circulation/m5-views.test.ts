import { describe, expect, it } from "vitest";
import { area } from "@grafita/geometry";
import type { Element, StairProps, View } from "@grafita/core";
import { vec2 } from "@grafita/core";
import { id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { bimPlans } from "../bim/bim-plans.ts";
import { createMarkerPlans } from "../elements/marker-plans.ts";
import { createPlanRegistry } from "../plan/plan-registry.ts";
import { derivePlan } from "../plan/derive-plan.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { createSolidRegistry, deriveSolids } from "../solids/solids.ts";
import { categoryOf, hiddenCategories } from "../view/categories.ts";
import { wedge } from "./circulation-model.ts";
import { stairLayout, U_GAP } from "./stair-layout.ts";

const at = (n: number, kind: string, props: Record<string, unknown>): Element => ({
  id: id(n),
  kind,
  levelId: LEVEL,
  props,
});
const STAIR: StairProps = {
  start: vec2(0, 0),
  rotation: 0,
  shape: "straight",
  turn: "left",
  width: 1000,
  risers: 16,
  riserHeight: 175,
  tread: 280,
};
const labels = { up: "SOBE", slope: (p: number) => `i = ${p.toFixed(1)}%` };
const plans = createPlanRegistry([
  ...bimPlans((m2) => `${m2.toFixed(2)} m²`, labels),
  ...createMarkerPlans((mm) => (mm / 1000).toFixed(2)),
]);

describe("stair layout", () => {
  it("lays a straight flight of risers − 1 treads ending at the full rise", () => {
    const layout = stairLayout(STAIR);
    expect(layout.treads).toHaveLength(15);
    expect(layout.landing).toBeUndefined();
    expect(layout.treads.at(-1)?.z).toBe(15 * 175);
    expect(area(layout.treads[0]?.ring ?? [])).toBeCloseTo(280 * 1000, 0);
  });

  it("turns an L stair with a square landing on the chosen side", () => {
    const left = stairLayout({ ...STAIR, shape: "l" });
    const right = stairLayout({ ...STAIR, shape: "l", turn: "right" });
    expect(left.landing).toBeDefined();
    expect(area(left.landing?.ring ?? [])).toBeCloseTo(1000 * 1000, 0);
    const lastY = (l: typeof left): number => l.path.at(-1)?.y ?? 0;
    expect(Math.sign(lastY(left))).toBe(-Math.sign(lastY(right)));
  });

  it("returns a U stair beside itself, a gap away", () => {
    const u = stairLayout({ ...STAIR, shape: "u" });
    const end = u.path.at(-1);
    expect(end).toBeDefined();
    expect(Math.abs(end?.y ?? 0)).toBeGreaterThanOrEqual(1000 + U_GAP - 1);
    expect(u.treads.length + 1).toBeLessThanOrEqual(STAIR.risers);
  });
});

describe("M5 plans and solids", () => {
  const model = modelOf([
    at(1, "column", {
      position: vec2(0, 0),
      rotation: 0,
      shape: "circle",
      width: 300,
      depth: 300,
      height: 2800,
      baseOffset: 0,
      material: "concrete",
    }),
    at(2, "foundation", {
      position: vec2(0, 0),
      rotation: 0,
      width: 1000,
      depth: 1000,
      thickness: 400,
      top: -500,
    }),
    at(3, "stair", { ...STAIR, start: vec2(2000, 0) }),
    at(4, "ramp", { start: vec2(0, 3000), end: vec2(5000, 3000), width: 1200, rise: 400 }),
  ]);

  it("draws a cut column, a hidden foundation, the stair arrow and the ramp slope", () => {
    const prims = derivePlan(model, LEVEL, plans);
    const of = (n: number) => prims.filter((p) => p.source === id(n));
    expect(of(1).some((p) => p.kind === "fill" && p.tone === "cut")).toBe(true);
    expect(of(2).every((p) => p.style === "beyond")).toBe(true);
    expect(of(3).some((p) => p.kind === "arc")).toBe(true);
    expect(of(3).some((p) => p.kind === "text")).toBe(false);
    expect(of(4).some((p) => p.kind === "text" && p.text === "i = 8.0%")).toBe(true);
  });

  it("builds structure, tread and ramp solids", () => {
    const solids = deriveSolids(model, createSolidRegistry(BIM_SOLIDS));
    const by = (n: number) => solids.filter((s) => s.source === id(n));
    expect(by(1)[0]?.material).toBe("structure");
    const footing = by(2)[0]?.mesh.positions ?? [];
    const zs = footing.filter((_, i) => i % 3 === 2);
    expect(Math.max(...zs)).toBe(-500);
    expect(Math.min(...zs)).toBe(-900);
    expect(by(3)[0]?.material).toBe("slab");
    expect(Math.max(...(by(3)[0]?.mesh.positions ?? []).filter((_, i) => i % 3 === 2))).toBe(
      15 * 175,
    );
    expect(by(4)).toHaveLength(1);
  });

  it("lifts solids to their level and gives a vão no solid of its own", () => {
    const upper = {
      ...model,
      levels: new Map([...model.levels].map(([k, l]) => [k, { ...l, elevation: 3000 as never }])),
    };
    const solids = deriveSolids(upper, createSolidRegistry(BIM_SOLIDS));
    const column = solids.find((s) => s.source === id(1));
    expect(Math.min(...(column?.mesh.positions ?? []).filter((_, i) => i % 3 === 2))).toBe(3000);
    const registry = createSolidRegistry(BIM_SOLIDS);
    expect(registry.solids(at(9, "opening", {}), model)).toEqual([]);
  });

  it("makes a closed wedge rising along the ring", () => {
    const mesh = wedge([vec2(0, 0), vec2(10, 0), vec2(10, 1), vec2(0, 1)], 0, 5);
    expect(mesh.indices.length % 3).toBe(0);
    expect(Math.max(...mesh.positions.filter((_, i) => i % 3 === 2))).toBe(5);
  });
});

describe("markers", () => {
  const scope = { model: modelOf([]), drawPart: () => [] };
  const draw = (e: Element) => plans.draw(e, scope);

  it("draws the axis bubbles, the level and the comment", () => {
    const axis = draw(at(1, "grid-axis", { a: vec2(0, 0), b: vec2(0, 5000), label: "A" }));
    expect(axis.flatMap((p) => (p.kind === "text" ? [p.text] : []))).toEqual(["A", "A"]);
    const mark = draw(at(2, "level-mark", { position: vec2(0, 0), level: 300 }));
    expect(mark.some((p) => p.kind === "text" && p.text === "0.30")).toBe(true);
    const text = "x".repeat(60);
    const comment = draw(at(3, "comment", { position: vec2(0, 0), text, hidden: false }));
    const label = comment.find((p) => p.kind === "text");
    expect(label?.kind === "text" && label.text.length).toBe(40);
    expect(draw(at(4, "comment", { position: vec2(0, 0), text, hidden: true }))).toEqual([]);
    expect(draw(at(5, "grid-axis", { a: vec2(1, 1), b: vec2(1, 1), label: "B" }))).toEqual([]);
  });

  it("files comments in their own category, hidden in every saved view", () => {
    expect(categoryOf(at(1, "comment", {}))).toBe("comments");
    expect(categoryOf(at(1, "column", {}))).toBe("walls");
    const view = {
      kind: "plan",
      template: "general",
      style: "technical",
      hidden: [],
    } as unknown as View;
    expect(hiddenCategories(view).has("comments")).toBe(true);
  });
});
