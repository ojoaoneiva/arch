import { describe, expect, it } from "vitest";
import { PLAN_ELEMENT_DEFINITIONS } from "../elements/plan-elements.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { reflection, rotation, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import { DEFAULT_WALL_OPENING, HOSTED_KINDS, WALL_OPENING } from "./openings.ts";

const registry = (() => {
  const created = createDefinitionRegistry([
    ...BIM_ELEMENT_DEFINITIONS,
    ...PLAN_ELEMENT_DEFINITIONS,
  ]);
  if (!created.ok) throw new Error("registry");
  return created.value;
})();

const column = {
  position: vec2(1000, 0),
  rotation: 0,
  shape: "rectangle",
  width: 200,
  depth: 300,
  height: 2800,
  baseOffset: 0,
  material: "concrete",
};
const stair = {
  start: vec2(0, 0),
  rotation: 0,
  shape: "l",
  turn: "left",
  width: 1000,
  risers: 16,
  riserHeight: 175,
  tread: 280,
};

describe("structure elements", () => {
  it("validates columns and foundations", () => {
    expect(registry.validate("column", column).ok).toBe(true);
    expect(registry.validate("column", { ...column, shape: "hex" }).ok).toBe(false);
    const foundation = {
      position: vec2(0, 0),
      rotation: 0,
      width: 1000,
      depth: 1000,
      thickness: 400,
      top: -500,
    };
    expect(registry.validate("foundation", foundation).ok).toBe(true);
    expect(registry.validate("foundation", { ...foundation, width: -1 }).ok).toBe(false);
  });

  it("moves and turns a column with the transform", () => {
    const moved = registry.transform("column", column, translation(vec2(10, 20)));
    expect(moved.ok && moved.value["position"]).toEqual(vec2(1010, 20));
    const turned = registry.transform("column", column, rotation(vec2(0, 0), Math.PI / 2));
    expect(turned.ok && (turned.value["rotation"] as number)).toBeCloseTo(Math.PI / 2);
  });
});

describe("circulation elements", () => {
  it("validates stairs and refuses a first flight past the risers", () => {
    expect(registry.validate("stair", stair).ok).toBe(true);
    expect(registry.validate("stair", { ...stair, risers: 1 }).ok).toBe(false);
    expect(registry.validate("stair", { ...stair, firstFlight: 16 }).ok).toBe(false);
    expect(registry.validate("stair", { ...stair, firstFlight: 8 }).ok).toBe(true);
  });

  it("flips the turn of a mirrored stair and keeps it on a move", () => {
    const mirror = reflection(vec2(0, 0), vec2(0, 1));
    const mirrored = registry.transform("stair", stair, mirror);
    expect(mirrored.ok && mirrored.value["turn"]).toBe("right");
    const moved = registry.transform("stair", stair, translation(vec2(5, 5)));
    expect(moved.ok && moved.value["turn"]).toBe("left");
    expect(moved.ok && moved.value["start"]).toEqual(vec2(5, 5));
    expect(moved.ok && "position" in moved.value).toBe(false);
  });

  it("moves both ends of a ramp", () => {
    const ramp = { start: vec2(0, 0), end: vec2(5000, 0), width: 1200, rise: 500 };
    expect(registry.validate("ramp", ramp).ok).toBe(true);
    const moved = registry.transform("ramp", ramp, translation(vec2(0, 100)));
    expect(moved.ok && moved.value["end"]).toEqual(vec2(5000, 100));
  });
});

describe("wall opening", () => {
  it("is hosted by a wall like doors and windows", () => {
    expect(HOSTED_KINDS.has(WALL_OPENING)).toBe(true);
    const props = {
      ...DEFAULT_WALL_OPENING,
      hostId: "00000000-0000-4000-8000-000000000001",
      position: 1000,
    };
    expect(registry.validate(WALL_OPENING, props).ok).toBe(true);
    expect(registry.validate(WALL_OPENING, { ...props, width: 0 }).ok).toBe(false);
    expect(registry.references(WALL_OPENING, props).elements[0]?.id).toBe(props.hostId);
  });
});

describe("markers", () => {
  it("validates grid axes, level marks and comments", () => {
    const axis = { a: vec2(0, 0), b: vec2(0, 5000), label: "A" };
    expect(registry.validate("grid-axis", axis).ok).toBe(true);
    expect(registry.validate("grid-axis", { ...axis, label: "TOO-LONG-LABEL" }).ok).toBe(false);
    expect(registry.validate("level-mark", { position: vec2(0, 0), level: 300 }).ok).toBe(true);
    const comment = { position: vec2(0, 0), text: "Ver com cliente", hidden: false };
    expect(registry.validate("comment", comment).ok).toBe(true);
    expect(registry.validate("comment", { ...comment, text: "" }).ok).toBe(false);
  });

  it("moves markers with the transform", () => {
    const m = translation(vec2(100, 0));
    const axis = registry.transform("grid-axis", { a: vec2(0, 0), b: vec2(0, 1), label: "1" }, m);
    expect(axis.ok && axis.value["b"]).toEqual(vec2(100, 1));
    const mark = registry.transform("level-mark", { position: vec2(0, 0), level: 0 }, m);
    expect(mark.ok && mark.value["position"]).toEqual(vec2(100, 0));
  });
});
