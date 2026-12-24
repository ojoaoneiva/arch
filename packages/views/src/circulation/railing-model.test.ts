import {
  DEFAULT_RAILING,
  RAILING,
  vec2,
  type Element,
  type ElementId,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { postStations, railingPlan, RAILING_SOLIDS } from "./railing-model.ts";

const railing = (infill: "glass" | "bars", end = vec2(3000, 0)): Element => ({
  id: "r" as ElementId,
  kind: RAILING,
  levelId: "l" as LevelId,
  props: { ...DEFAULT_RAILING, infill, start: vec2(0, 0), end },
});
const solids = (e: Element) => RAILING_SOLIDS[0]?.solids(e, undefined as never) ?? [];
const top = (positions: readonly number[]): number =>
  Math.max(...positions.filter((_, i) => i % 3 === 2));

describe("railing (M5B.21)", () => {
  it("draws the handrail as two lines 50 mm apart", () => {
    const lines = railingPlan.draw(railing("glass"), undefined as never);
    expect(lines).toHaveLength(2);
    const ys = lines.map((l) => (l.kind === "line" ? l.a.y : 0)).sort((a, b) => a - b);
    expect(ys).toEqual([-25, 25]);
  });

  it("puts posts at both ends, at most 1.2 m apart", () => {
    expect(postStations(3000)).toEqual([0, 1000, 2000, 3000]);
    expect(postStations(500)).toEqual([0, 500]);
  });

  it("builds the frame up to the handrail and a glass or bar infill", () => {
    const [frame, glass] = solids(railing("glass"));
    expect(frame?.material).toBe("frame");
    expect(top(frame?.mesh.positions ?? [])).toBe(1100);
    expect(glass?.material).toBe("glass");
    const [, bars] = solids(railing("bars"));
    expect(bars?.material).toBe("frame");
    expect(bars?.mesh.positions.length).toBeGreaterThan(glass?.mesh.positions.length ?? 0);
  });

  it("draws nothing for a railing of no length", () => {
    const empty = railing("glass", vec2(0, 0));
    expect(railingPlan.draw(empty, undefined as never)).toEqual([]);
    expect(solids(empty)).toEqual([]);
  });
});
