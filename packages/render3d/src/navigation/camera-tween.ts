/**
 * Smooth camera moves (M7.2): the view cube, framing and saved views glide in about 600 ms
 * instead of jumping.
 *
 * Geometry note: moving the eye in a straight line from the top view to the front view would
 * pass through the model and swing the view wildly near the target. Instead the target moves in
 * a straight line and the eye is kept **around** it: its offset from the target is written as a
 * distance, a turn in plan (azimuth) and an angle from the vertical (polar), and those three
 * numbers are blended. The azimuth takes the short way round. The distance blends in log scale,
 * so zooming far out and in feels even.
 */
import { vec3, type Vec3 } from "@grafita/core";

export interface Pose {
  readonly eye: Vec3;
  readonly target: Vec3;
}

export interface Tween {
  readonly from: Pose;
  readonly to: Pose;
  /** Milliseconds, the clock of `poseAt`. */
  readonly start: number;
  readonly duration: number;
}

export const TWEEN_MS = 600;

/** Slow start, slow end (cubic). */
export const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

interface Spherical {
  readonly r: number;
  readonly azimuth: number;
  readonly polar: number;
}

const sphericalOf = ({ eye, target }: Pose): Spherical => {
  const x = eye.x - target.x;
  const y = eye.y - target.y;
  const z = eye.z - target.z;
  const r = Math.max(Math.hypot(x, y, z), 1e-6);
  return { r, azimuth: Math.atan2(y, x), polar: Math.acos(Math.max(-1, Math.min(1, z / r))) };
};

/** The shortest signed turn from a to b, in (−π, π]. */
const turn = (a: number, b: number): number => {
  const d = (b - a) % (2 * Math.PI);
  if (d > Math.PI) return d - 2 * Math.PI;
  return d <= -Math.PI ? d + 2 * Math.PI : d;
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const mixVec = (a: Vec3, b: Vec3, t: number): Vec3 =>
  vec3(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t));

/** The pose part `t` (0 to 1, already eased) of the way. */
export const blendPose = (from: Pose, to: Pose, t: number): Pose => {
  const a = sphericalOf(from);
  const b = sphericalOf(to);
  const target = mixVec(from.target, to.target, t);
  const r = Math.exp(mix(Math.log(a.r), Math.log(b.r), t));
  const azimuth = a.azimuth + turn(a.azimuth, b.azimuth) * t;
  const polar = mix(a.polar, b.polar, t);
  const s = Math.sin(polar);
  const eye = vec3(
    target.x + r * s * Math.cos(azimuth),
    target.y + r * s * Math.sin(azimuth),
    target.z + r * Math.cos(polar),
  );
  return { eye, target };
};

export const tween = (from: Pose, to: Pose, start: number, duration = TWEEN_MS): Tween => ({
  from,
  to,
  start,
  duration,
});

/** Where the camera is at `now`, and whether the move has ended (then it is exactly `to`). */
export const poseAt = (move: Tween, now: number): { pose: Pose; done: boolean } => {
  const t = move.duration <= 0 ? 1 : (now - move.start) / move.duration;
  if (t >= 1) return { pose: move.to, done: true };
  return { pose: blendPose(move.from, move.to, easeInOut(Math.max(0, t))), done: false };
};
