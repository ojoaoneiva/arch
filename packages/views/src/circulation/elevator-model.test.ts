import {
  DEFAULT_ELEVATOR,
  ELEVATOR,
  SLAB,
  vec2,
  type Element,
  type ElementId,
  type LevelId,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { parapetStrips } from "../bim/parapet.ts";
import { slabPlan } from "../bim/surface-plan.ts";
import { elevatorPlan, ELEVATOR_SOLIDS } from "./elevator-model.ts";

const elevator: Element = {
  id: "e" as ElementId,
  kind: ELEVATOR,
  levelId: "l" as LevelId,
  props: { ...DEFAULT_ELEVATOR, position: vec2(0, 0), rotation: 0 },
};
const square = [vec2(0, 0), vec2(10000, 0), vec2(10000, 8000), vec2(0, 8000)];
const slab = (parapet?: number): Element => ({
  id: "s" as ElementId,
  kind: SLAB,
  levelId: "l" as LevelId,
  props: {
    boundary: square,
    offset: 0,
    thickness: 150,
    ...(parapet === undefined ? {} : { parapet }),
  },
});
const zs = (positions: readonly number[]) => positions.filter((_, i) => i % 3 === 2);

describe("elevator (M5C.9)", () => {
  it("draws the five shaft walls cut and the car as the reference plan, without diagonals", () => {
    const drawn = elevatorPlan.draw(elevator, undefined as never);
    expect(drawn.filter((p) => p.kind === "fill")).toHaveLength(5);
    // No line crosses the car from corner to corner.
    const w = DEFAULT_ELEVATOR.width / 2;
    const diagonal = drawn.some(
      (p) => p.kind === "line" && Math.abs(p.a.x - p.b.x) > w && p.a.y !== p.b.y,
    );
    expect(diagonal).toBe(false);
  });

  it("leaves the shaft to ordinary walls when it has none of its own (M5C.12)", () => {
    const bare: Element = { ...elevator, props: { ...elevator.props, ownWalls: false } };
    const drawn = elevatorPlan.draw(bare, undefined as never);
    expect(drawn.filter((p) => p.kind === "fill")).toHaveLength(0);
    expect(drawn.length).toBeGreaterThan(20);
    expect(ELEVATOR_SOLIDS.solids(bare, undefined as never)).toEqual([]);
  });

  it("raises the walls to the shaft height with a lintel over the door", () => {
    const [walls] = ELEVATOR_SOLIDS.solids(elevator, undefined as never);
    expect(walls?.material).toBe("wall");
    expect(Math.max(...zs(walls?.mesh.positions ?? []))).toBe(DEFAULT_ELEVATOR.height);
    expect(zs(walls?.mesh.positions ?? [])).toContain(DEFAULT_ELEVATOR.doorHeight);
  });
});

describe("slab parapet (M5C.9)", () => {
  it("puts a strip inside every edge, whichever way the ring turns", () => {
    const strips = parapetStrips({ boundary: square, offset: 0, thickness: 150, parapet: 1100 });
    expect(strips).toHaveLength(4);
    expect(strips[0]?.[2]).toEqual(vec2(10000, 150));
    const reversed = parapetStrips({
      boundary: [...square].reverse(),
      offset: 0,
      thickness: 150,
      parapet: 1100,
    });
    expect(reversed[0]?.[2]?.x).toBeGreaterThanOrEqual(0);
    expect(reversed[0]?.[2]?.x).toBeLessThanOrEqual(10000);
  });

  it("draws the parapet's inner face in plan only when there is one", () => {
    expect(slabPlan.draw(slab(), undefined as never)).toHaveLength(4);
    expect(slabPlan.draw(slab(1100), undefined as never)).toHaveLength(8);
  });
});
