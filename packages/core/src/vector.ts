/** Immutable 2D/3D vectors in millimetres. Plan is the XY plane; Z points up. */
import { TOLERANCE_MM, nearlyEqual } from "./units.ts";

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}
export interface Vec3 extends Vec2 {
  readonly z: number;
}

export const vec2 = (x: number, y: number): Vec2 => ({ x, y });
export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const add3 = (a: Vec3, b: Vec3): Vec3 => vec3(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub3 = (a: Vec3, b: Vec3): Vec3 => vec3(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale3 = (a: Vec3, k: number): Vec3 => vec3(a.x * k, a.y * k, a.z * k);
export const dot3 = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross3 = (a: Vec3, b: Vec3): Vec3 =>
  vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const length3 = (a: Vec3): number => Math.sqrt(dot3(a, a));

export const add2 = (a: Vec2, b: Vec2): Vec2 => vec2(a.x + b.x, a.y + b.y);
export const sub2 = (a: Vec2, b: Vec2): Vec2 => vec2(a.x - b.x, a.y - b.y);
export const length2 = (a: Vec2): number => Math.hypot(a.x, a.y);
export const distance2 = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
export const scale2 = (a: Vec2, k: number): Vec2 => vec2(a.x * k, a.y * k);
export const dot2 = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const cross2 = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;

/** Points closer than the tolerance are the same point. */
export const equals3 = (a: Vec3, b: Vec3, tolerance: number = TOLERANCE_MM): boolean =>
  nearlyEqual(a.x, b.x, tolerance) &&
  nearlyEqual(a.y, b.y, tolerance) &&
  nearlyEqual(a.z, b.z, tolerance);
export const equals2 = (a: Vec2, b: Vec2, tolerance: number = TOLERANCE_MM): boolean =>
  nearlyEqual(a.x, b.x, tolerance) && nearlyEqual(a.y, b.y, tolerance);
