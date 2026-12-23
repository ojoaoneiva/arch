import {
  addLevel,
  DEFAULT_WINDOW,
  mm,
  vec2,
  type Element,
  type LevelId,
  type Model,
} from "@grafita/core";
import { describe, expect, it } from "vitest";
import { house, houseElements, id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { buildSchedule } from "./schedules.ts";
import type { ScheduleCell } from "./schedule-types.ts";

const at = (n: number, kind: string, props: Record<string, unknown>): Element => ({
  id: id(n),
  kind,
  levelId: LEVEL,
  props,
});
const rules = (model: Model): string[] =>
  buildSchedule(model, "projectCheck").rows.map((r) => {
    const cell: ScheduleCell | undefined = r[1];
    return typeof cell === "object" ? cell.key.replace("check.rule.", "") : "";
  });
const stair = (riserHeight: number, tread: number): Record<string, unknown> => ({
  start: vec2(1000, 1000),
  rotation: 0,
  shape: "straight",
  turn: "left",
  width: 900,
  risers: 16,
  riserHeight,
  tread,
});

describe("project check", () => {
  it("finds nothing wrong in the sample house", () => {
    expect(rules(house())).toEqual([]);
  });

  it("flags open and repeated rooms, openings past or over each other", () => {
    const model = modelOf([
      ...houseElements(),
      at(60, "room", { seed: vec2(2500, 2000), name: "Sala 2", number: "" }),
      at(61, "room", { seed: vec2(9000, 9000), name: "Fora", number: "" }),
      at(62, "window", { ...DEFAULT_WINDOW, hostId: id(11), position: 2300 }),
      at(63, "window", { ...DEFAULT_WINDOW, hostId: id(12), position: 100 }),
    ]);
    expect(rules(model).sort()).toEqual(["openingOutsideWall", "openingsOverlap", "roomOpen"]);
    const numbered = modelOf(
      houseElements().map((e) =>
        e.kind === "room" ? { ...e, props: { ...e.props, number: "01" } } : e,
      ),
    );
    const again = { ...at(64, "room", { seed: vec2(9000, 9000), name: "B", number: "01" }) };
    expect(rules(modelOf([...numbered.elements.values(), again]))).toContain("roomNumberRepeated");
  });

  it("checks stairs against Blondel and the level above, ramps against 8,33 %", () => {
    const comfy = modelOf([at(70, "stair", stair(175, 290))]);
    expect(rules(comfy)).toEqual([]);
    const upper = addLevel({
      id: id(98) as unknown as LevelId,
      name: "Superior",
      elevation: mm(3000),
    });
    const applied = upper.apply(comfy, { registry: undefined as never });
    expect(applied.ok && rules(applied.value.model)).toEqual(["stairRise"]);
    expect(rules(modelOf([at(71, "stair", stair(190, 300))]))).toEqual(["stairComfort"]);
    const steep = at(72, "ramp", { start: vec2(0, 0), end: vec2(1000, 0), width: 1200, rise: 100 });
    expect(rules(modelOf([steep]))).toEqual(["rampSlope"]);
  });

  it("warns about spots outside the lot", () => {
    const terrain = at(80, "terrain", {
      boundary: [vec2(0, 0), vec2(1000, 0), vec2(1000, 1000)],
      points: [{ x: 5000, y: 5000, z: 0 }],
      interval: 500,
      setback: 0,
    });
    expect(rules(modelOf([terrain]))).toEqual(["spotOutsideLot"]);
  });
});
