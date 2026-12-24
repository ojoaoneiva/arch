/**
 * Walking through the model (M7.1), first person, in model millimetres with Z up.
 *
 * The camera is an eye with a heading: `yaw` turns in plan from +X towards +Y, `pitch` looks up
 * (positive) or down. Walking moves the eye in plan along the heading; gravity keeps it at the
 * eye height above the floor under it, climbing steps up to STEP_UP. The body is a short column
 * of radius BODY_RADIUS tested at knee, chest and eye height; when it would hit a wall it slides
 * along it (the step loses the part that goes into the wall). Free flight drops gravity and
 * collision and moves along the full view direction.
 */
import { vec3, type Vec3 } from "@grafita/core";
import type { CollisionWorld } from "./collision-world.ts";

export const WALK_SPEED = 1400;
export const RUN_FACTOR = 3;
export const STEP_UP = 350;
export const BODY_RADIUS = 250;
export const EYE_HEIGHT = 1600;
export const EYE_LIMITS = { min: 800, max: 2500 } as const;
export const SPEED_LIMITS = { min: 0.25, max: 8 } as const;
const TURN_SPEED = Math.PI / 2;
const LOOK_PER_PIXEL = 0.004;
const PITCH_LIMIT = (85 * Math.PI) / 180;
/** Body heights above the feet that are tested for walls: above a step, chest, eye. */
const BODY_HEIGHTS = [STEP_UP + 100, 1100] as const;

export interface WalkState {
  readonly eye: Vec3;
  readonly yaw: number;
  readonly pitch: number;
  /** Eye above the floor. */
  readonly height: number;
  /** Multiplies the walking speed (the mouse wheel changes it). */
  readonly speed: number;
  readonly fly: boolean;
}

/** Each axis from −1 to 1. */
export interface MoveInput {
  readonly forward: number;
  readonly right: number;
  readonly up: number;
  readonly turn: number;
  readonly zoom: number;
  readonly run: boolean;
}

const axis = (
  keys: ReadonlySet<string>,
  plus: readonly string[],
  minus: readonly string[],
): number => (plus.some((k) => keys.has(k)) ? 1 : 0) - (minus.some((k) => keys.has(k)) ? 1 : 0);

/** Keyboard codes (`KeyboardEvent.code`) held → what they ask for. */
export const keysToInput = (keys: ReadonlySet<string>): MoveInput => ({
  forward: axis(keys, ["KeyW", "ArrowUp"], ["KeyS", "ArrowDown"]),
  right: axis(keys, ["KeyD"], ["KeyA"]),
  up: axis(keys, ["KeyE", "PageUp"], ["KeyQ", "PageDown"]),
  turn: axis(keys, ["ArrowRight"], ["ArrowLeft"]),
  zoom: axis(keys, ["Equal", "NumpadAdd"], ["Minus", "NumpadSubtract"]),
  run: keys.has("ShiftLeft") || keys.has("ShiftRight"),
});

/** Codes the navigation consumes, so they do not reach the drawing shortcuts. */
export const NAVIGATION_KEYS: ReadonlySet<string> = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "KeyQ",
  "KeyE",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "PageUp",
  "PageDown",
  "Equal",
  "NumpadAdd",
  "Minus",
  "NumpadSubtract",
]);

export const isMoving = (input: MoveInput): boolean =>
  input.forward !== 0 ||
  input.right !== 0 ||
  input.up !== 0 ||
  input.turn !== 0 ||
  input.zoom !== 0;

export const lookDirection = (state: Pick<WalkState, "yaw" | "pitch">): Vec3 => {
  const c = Math.cos(state.pitch);
  return vec3(Math.cos(state.yaw) * c, Math.sin(state.yaw) * c, Math.sin(state.pitch));
};

/** A point one metre ahead of the eye, for a camera's look-at. */
export const walkTarget = (state: WalkState): Vec3 => {
  const d = lookDirection(state);
  return vec3(state.eye.x + d.x * 1000, state.eye.y + d.y * 1000, state.eye.z + d.z * 1000);
};

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Dragging the mouse turns the head: right turns right, up looks up. */
export const lookBy = (state: WalkState, dx: number, dy: number): WalkState => ({
  ...state,
  yaw: state.yaw - dx * LOOK_PER_PIXEL,
  pitch: clamp(state.pitch - dy * LOOK_PER_PIXEL, -PITCH_LIMIT, PITCH_LIMIT),
});

/** The wheel changes the speed by steps of about 20 %. */
export const speedBy = (state: WalkState, wheel: number): WalkState => ({
  ...state,
  speed: clamp(state.speed * Math.pow(1.2, -Math.sign(wheel)), SPEED_LIMITS.min, SPEED_LIMITS.max),
});

const slide = (delta: Vec3, normal: { x: number; y: number }): Vec3 => {
  const into = delta.x * normal.x + delta.y * normal.y;
  return vec3(delta.x - normal.x * into, delta.y - normal.y * into, 0);
};

const hitsAt = (world: CollisionWorld, eye: Vec3, delta: Vec3, feet: number) => {
  const length = Math.hypot(delta.x, delta.y);
  if (length === 0) return undefined;
  const reach = (length + BODY_RADIUS) / length;
  const zs = [...BODY_HEIGHTS.map((h) => feet + h), eye.z];
  for (const z of zs) {
    const from = vec3(eye.x, eye.y, z);
    const to = vec3(eye.x + delta.x * reach, eye.y + delta.y * reach, z);
    const hit = world.blocked(from, to);
    if (hit !== undefined) return hit;
  }
  return undefined;
};

/** The step in plan after walls: whole, slid along the wall, or nothing. */
const freeStep = (world: CollisionWorld, eye: Vec3, delta: Vec3, feet: number): Vec3 => {
  const hit = hitsAt(world, eye, delta, feet);
  if (hit === undefined) return delta;
  const along = slide(delta, hit.normal);
  return hitsAt(world, eye, along, feet) === undefined ? along : vec3(0, 0, 0);
};

const planStep = (state: WalkState, input: MoveInput, distance: number): Vec3 => {
  const forward = state.fly
    ? lookDirection(state)
    : vec3(Math.cos(state.yaw), Math.sin(state.yaw), 0);
  const right = vec3(Math.sin(state.yaw), -Math.cos(state.yaw), 0);
  const f = input.forward * distance;
  const r = input.right * distance;
  return vec3(forward.x * f + right.x * r, forward.y * f + right.y * r, forward.z * f);
};

const grounded = (world: CollisionWorld, eye: Vec3, height: number): number => {
  const feet = eye.z - height;
  const floor = world.floorBelow(eye.x, eye.y, feet + STEP_UP);
  return floor === undefined ? eye.z : floor + height;
};

const flying = (state: WalkState, input: MoveInput, distance: number): WalkState => {
  const d = planStep(state, input, distance);
  const eye = vec3(state.eye.x + d.x, state.eye.y + d.y, state.eye.z + d.z + input.up * distance);
  return { ...state, eye };
};

/** One frame of walking: `seconds` since the last one, a collision world unless flying. */
export const stepWalk = (
  state: WalkState,
  input: MoveInput,
  seconds: number,
  world: CollisionWorld | undefined,
): WalkState => {
  const distance = WALK_SPEED * state.speed * (input.run ? RUN_FACTOR : 1) * seconds;
  const turned = { ...state, yaw: state.yaw - input.turn * TURN_SPEED * seconds };
  if (state.fly || world === undefined) return flying(turned, input, distance);
  const height = clamp(state.height + input.up * 1000 * seconds, EYE_LIMITS.min, EYE_LIMITS.max);
  const feet = state.eye.z - state.height;
  const d = freeStep(world, state.eye, planStep(turned, input, distance), feet);
  const moved = vec3(state.eye.x + d.x, state.eye.y + d.y, feet + height);
  return { ...turned, height, eye: vec3(moved.x, moved.y, grounded(world, moved, height)) };
};

type Pose = { readonly eye: Vec3; readonly target: Vec3 };
type Building = NonNullable<CollisionWorld["building"]>;

const inside = (p: Vec3, b: Building, margin: number): boolean =>
  p.x > b.min.x - margin &&
  p.x < b.max.x + margin &&
  p.y > b.min.y - margin &&
  p.y < b.max.y + margin &&
  p.z > b.min.z - margin &&
  p.z < b.max.z + margin;

/** Three metres out from the building on the side the camera is, facing its middle. */
const outside = (pose: Pose, b: Building, world: CollisionWorld) => {
  const cx = (b.min.x + b.max.x) / 2;
  const cy = (b.min.y + b.max.y) / 2;
  const dx = pose.eye.x - cx;
  const dy = pose.eye.y - cy;
  const length = Math.hypot(dx, dy);
  const [ux, uy] = length < 1 ? [0, -1] : [dx / length, dy / length];
  const reach = Math.hypot(b.max.x - b.min.x, b.max.y - b.min.y) / 2 + 3000;
  const x = cx + ux * reach;
  const y = cy + uy * reach;
  const floor = world.floorBelow(x, y, b.min.z + 2000) ?? b.min.z;
  return { x, y, floor, yaw: Math.atan2(-uy, -ux) };
};

/** Over the point the orbit looked at, facing the way the orbit faced in plan. */
const atTarget = (pose: Pose, world: CollisionWorld | undefined) => {
  const dx = pose.target.x - pose.eye.x;
  const dy = pose.target.y - pose.eye.y;
  const yaw = Math.hypot(dx, dy) < 1 ? Math.PI / 2 : Math.atan2(dy, dx);
  const { x, y } = pose.target;
  const floor = world?.floorBelow(x, y, pose.target.z + STEP_UP) ?? pose.target.z;
  return { x, y, floor, yaw };
};

/**
 * Entering the walk from the orbit. With the camera inside the building (or close, zoomed into
 * a room), the eye goes over the point the orbit looked at; from outside, it stands on the
 * ground three metres in front of the building on the camera's side, facing it. Either way at
 * the eye height above the floor.
 */
export const enterWalk = (
  pose: Pose,
  world: CollisionWorld | undefined,
  height: number = EYE_HEIGHT,
): WalkState => {
  const building = world?.building;
  const start =
    world === undefined || building === undefined || inside(pose.eye, building, 1000)
      ? atTarget(pose, world)
      : outside(pose, building, world);
  const eye = vec3(start.x, start.y, start.floor + height);
  return { eye, yaw: start.yaw, pitch: 0, height, speed: 1, fly: false };
};
