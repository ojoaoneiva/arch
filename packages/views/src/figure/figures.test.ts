import { DEFAULT_ENTOURAGE, vec2, type Element, type View, type ViewId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { at, id, modelOf } from "../bim/house.fixture.ts";
import type { DrawingPrimitive, FillPrimitive } from "../primitives/primitives.ts";
import { house, planView, registries } from "../testing/view-testing.ts";
import { deriveView } from "../view/derive-view.ts";
import { PLAIN_FORMAT } from "../view/view-format.ts";
import { figureCards } from "./figure-cards.ts";
import { personDrawing } from "./people-figures.ts";
import { visibleRegion } from "./visible-region.ts";

const plant = (n: number, x: number, y: number): Element =>
  at(n, "library-object", {
    model: "coconut-palm",
    variant: 1,
    position: vec2(x, y),
    rotation: 0,
    mirrored: false,
    elevation: 0,
    scale: 1,
    seed: 1,
  });
const person = (n: number, x: number, y: number, more: object = {}): Element =>
  at(n, "entourage", { ...DEFAULT_ENTOURAGE, position: vec2(x, y), ...more });

const PLANT = id(70);
const PERSON = id(71);

const drawn = (patch: Partial<View>, extra: readonly Element[]): readonly DrawingPrimitive[] => {
  const model = modelOf([...house().elements.values(), ...extra]);
  return deriveView(model, planView(patch), registries, PLAIN_FORMAT);
};
const of = (all: readonly DrawingPrimitive[], source: string) =>
  all.filter((p) => p.source === source);
const fills = (all: readonly DrawingPrimitive[]) =>
  all.filter((p): p is FillPrimitive => p.kind === "fill");

const elevation: Partial<View> = {
  kind: "elevation",
  line: { a: vec2(-9000, -9000), b: vec2(9000, -9000) },
  depth: 40_000,
};

describe("plants in the illustrated styles (M10.26)", () => {
  const palm = [plant(70, -4000, -4000)];

  it("replaces the plan symbol by patches or lines, and leaves the working styles alone", () => {
    const symbol = of(drawn({}, palm), PLANT);
    expect(fills(symbol)).toHaveLength(0);
    const garden = of(drawn({ style: "garden" }, palm), PLANT);
    expect(garden.every((p) => p.kind === "fill" && p.tone === "plant")).toBe(true);
    expect(new Set(fills(garden).map((f) => f.shade?.step)).size).toBe(4);
    const lined = of(drawn({ style: "presentation" }, palm), PLANT);
    expect(lined.some((p) => p.kind === "line" && p.style === "plant")).toBe(true);
  });

  it("stands the plant in an elevation instead of its box", () => {
    const boxed = of(drawn(elevation, palm), PLANT);
    expect(boxed.some((p) => p.kind === "line" && p.style === "object")).toBe(true);
    const shown = of(drawn({ ...elevation, style: "garden" }, palm), PLANT);
    expect(shown.length).toBeGreaterThan(10);
    expect(shown.every((p) => p.kind === "fill")).toBe(true);
    const top = Math.max(...fills(shown).flatMap((f) => f.ring.map((p) => p.y)));
    expect(top).toBeGreaterThan(3000);
  });

  it("cuts a plant that stands behind the building at the building's edge", () => {
    const behind = fills(
      of(drawn({ ...elevation, style: "garden" }, [plant(70, 5000, 7000)]), PLANT),
    );
    const xs = behind.flatMap((f) => f.ring.map((p) => p.x));
    const whole = fills(
      of(drawn({ ...elevation, style: "garden" }, [plant(70, 5000, -7000)]), PLANT),
    );
    // The crown rises over the roof; the trunk is hidden by the walls.
    const low = (all: readonly FillPrimitive[]) =>
      Math.min(...all.flatMap((f) => f.ring.map((p) => p.y)));
    expect(xs.length).toBeGreaterThan(0);
    expect(low(whole)).toBeLessThan(100);
    expect(low(behind)).toBeGreaterThan(500);
  });
});

describe("people (M10.27)", () => {
  const someone = [person(71, -3000, -3000)];

  it("show by style, by view, and never when hidden", () => {
    const count = (patch: Partial<View>) => of(drawn(patch, someone), PERSON).length;
    expect(count({})).toBe(0);
    expect(count({ people: true })).toBeGreaterThan(0);
    expect(count({ style: "garden" })).toBeGreaterThan(0);
    expect(count({ style: "garden", people: false })).toBe(0);
    expect(count({ style: "garden", hidden: ["people"] })).toBe(0);
    expect(count({ ...elevation, style: "soft" })).toBeGreaterThan(0);
    expect(count(elevation)).toBe(0);
  });

  it("belong to one view while that view exists", () => {
    const view = planView({ style: "garden" });
    const other = "00000000-0000-4000-8000-0000000000aa" as ViewId;
    const model = modelOf([person(71, 0, 0, { onlyView: other })]);
    const known = { ...model, views: new Map([[other, { ...view, id: other }]]) };
    const cards = (m: typeof known, shownIn: ViewId) =>
      figureCards(m, { people: true, view: shownIn }).length;
    expect(cards(known, view.id)).toBe(0);
    expect(cards(known, other)).toBe(1);
    expect(cards({ ...known, views: new Map() }, view.id)).toBe(1);
  });

  it("draws a person of 1.70 m in one piece", () => {
    const [body] = personDrawing("standing", "side");
    expect(body?.shapes).toHaveLength(1);
    const ys = body?.shapes.flat(2).map((p) => p.y) ?? [];
    expect(Math.max(...ys)).toBeCloseTo(1704, -1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-10);
  });
});

describe("the visible part of a figure", () => {
  const box = { x0: 0, x1: 1000, y0: 0, y1: 1000 };

  it("is all, none, or cut where something begins", () => {
    expect(visibleRegion(() => true, box)).toBe("all");
    expect(visibleRegion(() => false, box)).toBe("none");
    const region = visibleRegion((p) => p.x < 333, box);
    if (typeof region === "string") throw new Error(region);
    const edge = Math.max(...region.flat(2).map((p) => p.x));
    expect(Math.abs(edge - 333)).toBeLessThan(2);
  });
});
