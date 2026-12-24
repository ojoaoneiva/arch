import { describe, expect, it } from "vitest";
import { TERRAIN, type Element, type ElementId, type Model } from "@grafita/core";
import { house } from "../bim/house.fixture.ts";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import { groundBand, levelMarks, signOf } from "./level-marks.ts";
import type { ViewFormat } from "./view-format.ts";

const format = { decimal: (v: number, d: number) => v.toFixed(d) } as unknown as ViewFormat;
const drawn: DrawingPrimitive[] = [
  {
    kind: "line",
    source: "x" as never,
    a: { x: 0, y: 0 },
    b: { x: 5000, y: 2800 },
    style: "detail",
  },
];

describe("level marks and the ground (M5B.8)", () => {
  it("signs levels above, at and below zero", () => {
    expect([signOf(500), signOf(0), signOf(-500)]).toEqual(["+", "±", ""]);
  });

  it("marks each level left of the building and draws nothing for an empty view", () => {
    const marks = levelMarks(house(), drawn, format);
    const xs = marks.flatMap((p) => (p.kind === "line" ? [p.a.x] : []));
    expect(Math.min(...xs)).toBeLessThan(0);
    expect(levelMarks(house(), [], format)).toEqual([]);
  });

  it("draws a wider ground band in an elevation, and none over a modelled terrain", () => {
    const depth = (kind: "section" | "elevation"): number => {
      const [band] = groundBand(house(), drawn, kind);
      return band?.kind === "fill" ? -Math.min(...band.ring.map((q) => q.y)) : 0;
    };
    expect(depth("elevation")).toBeGreaterThan(depth("section"));
    const model = house();
    const terrain = { id: "t" as ElementId, kind: TERRAIN } as unknown as Element;
    const withTerrain: Model = { ...model, elements: new Map([[terrain.id, terrain]]) };
    expect(groundBand(withTerrain, drawn, "section")).toEqual([]);
  });
});
