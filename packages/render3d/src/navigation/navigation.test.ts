import { describe, expect, it } from "vitest";
import { vec3, type ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import { collisionWorld } from "./collision-world.ts";
import {
  BODY_RADIUS,
  enterWalk,
  isMoving,
  keysToInput,
  lookBy,
  lookDirection,
  speedBy,
  stepWalk,
  walkTarget,
  type MoveInput,
  type WalkState,
} from "./walk.ts";

const solid = (
  material: Solid["material"],
  center: { x: number; y: number },
  size: { x: number; y: number; z0: number; z1: number },
  source = "e",
): Solid => ({ source: source as ElementId, mesh: box(center, size), material });

/** A 20 m floor slab with its top at 0, a wall along x = 3 m, a step and a door leaf. */
const room = (): Solid[] => [
  solid("slab", { x: 0, y: 0 }, { x: 20000, y: 20000, z0: -200, z1: 0 }),
  solid("wall", { x: 3000, y: 0 }, { x: 200, y: 6000, z0: 0, z1: 2800 }),
  solid("floor", { x: -3000, y: 0 }, { x: 2000, y: 2000, z0: 0, z1: 170 }),
  solid("frame", { x: 0, y: 3000 }, { x: 900, y: 40, z0: 0, z1: 2100 }, "door"),
  solid("vegetation", { x: 0, y: -3000 }, { x: 1000, y: 1000, z0: 0, z1: 3000 }),
];

const idle: MoveInput = { forward: 0, right: 0, up: 0, turn: 0, zoom: 0, run: false };

const walker = (eye = vec3(0, 0, 1600), yaw = 0): WalkState => ({
  eye,
  yaw,
  pitch: 0,
  height: 1600,
  speed: 1,
  fly: false,
});

const walkFor = (
  state: WalkState,
  input: MoveInput,
  seconds: number,
  world = collisionWorld(room()),
) => {
  let s = state;
  for (let t = 0; t < seconds; t += 0.02) s = stepWalk(s, input, 0.02, world);
  return s;
};

describe("collision world", () => {
  const world = collisionWorld(room(), { passable: new Set(["door" as ElementId]) });

  it("finds the highest floor under a height", () => {
    expect(world.floorBelow(0, 0, 1000)).toBeCloseTo(0);
    expect(world.floorBelow(-3000, 0, 1000)).toBeCloseTo(170);
    expect(world.floorBelow(-3000, 0, 100)).toBeCloseTo(0);
    expect(world.floorBelow(50000, 0, 1000)).toBeUndefined();
  });

  it("blocks a segment through a wall and tells its normal", () => {
    const hit = world.blocked(vec3(2000, 0, 1000), vec3(4000, 0, 1000));
    expect(hit?.t).toBeCloseTo(0.45);
    expect(Math.abs(hit?.normal.x ?? 0)).toBeCloseTo(1);
    expect(world.blocked(vec3(0, 0, 1000), vec3(1000, 0, 1000))).toBeUndefined();
  });

  it("lets doors and trees through, and counts what it keeps", () => {
    expect(world.blocked(vec3(0, 2000, 1000), vec3(0, 4000, 1000))).toBeUndefined();
    expect(world.blocked(vec3(0, -2000, 1000), vec3(0, -4000, 1000))).toBeUndefined();
    const closed = collisionWorld(room());
    expect(closed.blocked(vec3(0, 2000, 1000), vec3(0, 4000, 1000))).toBeDefined();
    expect(closed.triangles).toBeGreaterThan(world.triangles);
  });

  it("ignores degenerate triangles", () => {
    const flat: Solid = {
      source: "x" as ElementId,
      mesh: { positions: [0, 0, 0, 1, 1, 1, 2, 2, 2], indices: [0, 1, 2] },
      material: "wall",
    };
    expect(collisionWorld([flat]).blocked(vec3(-1, 1, 1), vec3(3, 1, 1))).toBeUndefined();
  });
});

describe("walking", () => {
  it("reads held keys", () => {
    const input = keysToInput(new Set(["KeyW", "KeyD", "ShiftLeft", "KeyQ", "ArrowLeft", "Equal"]));
    expect(input).toEqual({ forward: 1, right: 1, up: -1, turn: -1, zoom: 1, run: true });
    expect(isMoving(input)).toBe(true);
    expect(isMoving(idle)).toBe(false);
  });

  it("walks forward at walking speed and stops at a wall, sliding along it", () => {
    const forward = { ...idle, forward: 1 };
    const one = walkFor(walker(), forward, 1);
    expect(one.eye.x).toBeGreaterThan(1300);
    const far = walkFor(walker(), forward, 4);
    expect(far.eye.x).toBeLessThan(3000 - 100 - BODY_RADIUS + 30);
    const slanted = walkFor(walker(vec3(2500, 0, 1600), Math.PI / 4), forward, 1);
    expect(slanted.eye.y).toBeGreaterThan(500);
    expect(slanted.eye.x).toBeLessThan(2900);
  });

  it("climbs a step and keeps the eye height above the floor", () => {
    const back = walkFor(walker(vec3(-1000, 0, 1600), Math.PI), { ...idle, forward: 1 }, 1.5);
    expect(back.eye.x).toBeLessThan(-2000);
    expect(back.eye.z).toBeCloseTo(1770);
  });

  it("runs three times faster and turns with the arrows", () => {
    const run = walkFor(walker(vec3(-8000, -8000, 1600)), { ...idle, forward: 1, run: true }, 1);
    expect(run.eye.x).toBeGreaterThan(-8000 + 4000);
    const turned = stepWalk(walker(), { ...idle, turn: 1 }, 1, undefined);
    expect(turned.yaw).toBeCloseTo(-Math.PI / 2);
  });

  it("changes the eye height with Q and E, within limits", () => {
    const up = walkFor(walker(), { ...idle, up: 1 }, 2);
    expect(up.height).toBe(2500);
    expect(up.eye.z).toBeCloseTo(2500);
  });

  it("flies through walls and up along the view", () => {
    const fly = { ...walker(), fly: true, pitch: Math.PI / 2 - 0.01 };
    const s = stepWalk(fly, { ...idle, forward: 1, up: 1 }, 1, collisionWorld(room()));
    expect(s.eye.z).toBeGreaterThan(1600 + 2000);
    const through = walkFor({ ...walker(), fly: true }, { ...idle, forward: 1 }, 4);
    expect(through.eye.x).toBeGreaterThan(5000);
  });

  it("stays put over nothing, without a floor", () => {
    const away = walkFor(walker(vec3(30000, 0, 5000)), { ...idle, right: 1 }, 0.5);
    expect(away.eye.z).toBe(5000);
    expect(away.eye.y).toBeLessThan(0);
  });

  it("looks around by dragging and changes speed with the wheel", () => {
    const looked = lookBy(walker(), 100, -1000);
    expect(looked.yaw).toBeCloseTo(-0.4);
    expect(looked.pitch).toBeCloseTo((85 * Math.PI) / 180);
    expect(speedBy(walker(), -1).speed).toBeCloseTo(1.2);
    expect(speedBy({ ...walker(), speed: 8 }, -1).speed).toBe(8);
    const d = lookDirection({ yaw: Math.PI / 2, pitch: 0 });
    expect(d.y).toBeCloseTo(1);
    expect(walkTarget(walker()).x).toBeCloseTo(1000);
  });

  it("enters the walk over the orbit's target from inside, facing its way in plan", () => {
    const world = collisionWorld(room());
    const s = enterWalk({ eye: vec3(-6000, 0, 2500), target: vec3(-3000, 0, 1000) }, world);
    expect(s.eye).toEqual(vec3(-3000, 0, 1770));
    expect(s.yaw).toBeCloseTo(0);
    expect(s.fly).toBe(false);
    const top = enterWalk({ eye: vec3(0, 0, 9000), target: vec3(0, 0, 0) }, undefined, 1200);
    expect(top.yaw).toBeCloseTo(Math.PI / 2);
    expect(top.eye.z).toBe(1200);
  });

  it("enters from outside on the ground in front of the building, facing it", () => {
    const house = room().slice(1, 3);
    const world = collisionWorld([
      ...house,
      solid("terrain", { x: 0, y: 0 }, { x: 90000, y: 90000, z0: -500, z1: -100 }),
    ]);
    expect(world.building?.min.x).toBeCloseTo(-4000);
    const s = enterWalk({ eye: vec3(0, -40000, 20000), target: vec3(0, 0, 0) }, world);
    expect(s.eye.x).toBeCloseTo(-364, -1);
    expect(s.eye.y).toBeLessThan(-4000 - 2900);
    expect(s.eye.z).toBeCloseTo(1500);
    expect(s.yaw).toBeCloseTo(Math.PI / 2, 1);
    const above = enterWalk({ eye: vec3(-450, 0, 40000), target: vec3(0, 0, 0) }, world);
    expect(above.eye.y).toBeLessThan(-6000);
    const bare = collisionWorld(house);
    expect(enterWalk({ eye: vec3(90000, 0, 0), target: vec3(0, 0, 0) }, bare).eye.z).toBe(1600);
  });
});
