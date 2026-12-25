/**
 * The keyboard in the orbit (M7.2), held keys moving the camera smoothly every frame.
 * Speeds grow with the distance to the target, so the same key works for a room and a city.
 * - forward and back (W, S, ↑, ↓): eye and target move together along the view in plan;
 * - left and right (A, D): eye and target slide sideways (pan);
 * - Q and E, ← and →: the eye turns around the target;
 * - + and −: the eye moves towards or away from the target (zoom).
 */
import { vec3 } from "@grafita/core";
import type { Pose } from "./camera-tween.ts";
import type { MoveInput } from "./walk.ts";

const PAN_PER_SECOND = 0.8;
const TURN_PER_SECOND = Math.PI / 3;
const ZOOM_PER_SECOND = 1.5;
const MIN_DISTANCE = 300;

const rotateAround = (pose: Pose, angle: number): Pose => {
  const x = pose.eye.x - pose.target.x;
  const y = pose.eye.y - pose.target.y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const eye = vec3(pose.target.x + x * c - y * s, pose.target.y + x * s + y * c, pose.eye.z);
  return { eye, target: pose.target };
};

const zoomed = (pose: Pose, factor: number): Pose => {
  const d = vec3(
    pose.eye.x - pose.target.x,
    pose.eye.y - pose.target.y,
    pose.eye.z - pose.target.z,
  );
  const length = Math.hypot(d.x, d.y, d.z);
  const k = Math.max(MIN_DISTANCE / length, factor);
  const eye = vec3(pose.target.x + d.x * k, pose.target.y + d.y * k, pose.target.z + d.z * k);
  return { eye, target: pose.target };
};

const panned = (pose: Pose, forward: number, right: number): Pose => {
  const dx = pose.target.x - pose.eye.x;
  const dy = pose.target.y - pose.eye.y;
  const plan = Math.hypot(dx, dy);
  // Looking straight down: "forward" is up the screen, taken as +Y.
  const [fx, fy] = plan < 1e-6 ? [0, 1] : [dx / plan, dy / plan];
  const mx = fx * forward + fy * right;
  const my = fy * forward - fx * right;
  const move = (p: Pose["eye"]) => vec3(p.x + mx, p.y + my, p.z);
  return { eye: move(pose.eye), target: move(pose.target) };
};

/** The pose after `seconds` of the held keys. */
export const orbitStep = (pose: Pose, input: MoveInput, seconds: number): Pose => {
  const distance = Math.hypot(
    pose.eye.x - pose.target.x,
    pose.eye.y - pose.target.y,
    pose.eye.z - pose.target.z,
  );
  const fast = input.run ? 3 : 1;
  const step = distance * PAN_PER_SECOND * seconds * fast;
  const moved = panned(pose, input.forward * step, input.right * step);
  const turned = rotateAround(moved, (input.up + input.turn) * TURN_PER_SECOND * seconds * fast);
  return input.zoom === 0
    ? turned
    : zoomed(turned, Math.exp(-input.zoom * ZOOM_PER_SECOND * seconds * fast));
};
