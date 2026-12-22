/**
 * 2D affine transforms of the plan (move, rotate, mirror, scale). A transform maps a point
 * (x, y) to (a·x + c·y + e, b·x + d·y + f): the 2×2 part [a c; b d] turns, mirrors and scales,
 * (e, f) moves. Composing transforms is multiplying these matrices.
 */
import { vec2, type Vec2 } from "./vector.ts";

export interface Affine2 {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

export const IDENTITY: Affine2 = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

export const applyAffine = (m: Affine2, p: Vec2): Vec2 =>
  vec2(m.a * p.x + m.c * p.y + m.e, m.b * p.x + m.d * p.y + m.f);

/** `compose(first, second)`: apply `first`, then `second`. (Not named `then`: a module exporting `then` becomes a thenable and dynamic imports of it never settle.) */
export const compose = (first: Affine2, second: Affine2): Affine2 => ({
  a: second.a * first.a + second.c * first.b,
  b: second.b * first.a + second.d * first.b,
  c: second.a * first.c + second.c * first.d,
  d: second.b * first.c + second.d * first.d,
  e: second.a * first.e + second.c * first.f + second.e,
  f: second.b * first.e + second.d * first.f + second.f,
});

export const translation = (delta: Vec2): Affine2 => ({ ...IDENTITY, e: delta.x, f: delta.y });

/** Turns by `angle` radians (counter-clockwise) around `center`. */
export const rotation = (center: Vec2, angle: number): Affine2 => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const turn: Affine2 = { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 };
  return compose(compose(translation(vec2(-center.x, -center.y)), turn), translation(center));
};

/** Uniform scale by `factor` around `center`. */
export const scaling = (center: Vec2, factor: number): Affine2 => {
  const grow: Affine2 = { a: factor, b: 0, c: 0, d: factor, e: 0, f: 0 };
  return compose(compose(translation(vec2(-center.x, -center.y)), grow), translation(center));
};

/** Mirrors across the line through `p` and `q` (which must differ). */
export const reflection = (p: Vec2, q: Vec2): Affine2 => {
  const angle = Math.atan2(q.y - p.y, q.x - p.x);
  const cos = Math.cos(2 * angle);
  const sin = Math.sin(2 * angle);
  const flip: Affine2 = { a: cos, b: sin, c: sin, d: -cos, e: 0, f: 0 };
  return compose(compose(translation(vec2(-p.x, -p.y)), flip), translation(p));
};

/** Area factor of the transform; negative when it mirrors. */
export const determinant = (m: Affine2): number => m.a * m.d - m.b * m.c;

/** Length factor of a similarity transform (rotation, mirror, uniform scale). */
export const lengthFactor = (m: Affine2): number => Math.sqrt(Math.abs(determinant(m)));

export const mirrors = (m: Affine2): boolean => determinant(m) < 0;
