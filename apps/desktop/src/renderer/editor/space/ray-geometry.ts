/**
 * Where the pointer means in space (M10.8, ADR-068). The screen gives a ray, not a point; a tool
 * needs a point, so the ray is met with something known:
 *
 * - a horizontal plane at the height of the base point: the ray o + t·d reaches height z at
 *   t = (z − o.z) / d.z. This turns the 3D pointer into a point of the plan, so the plan's
 *   tools and snaps work unchanged;
 * - an axis through the base point (an arrow key locks it): a ray and a line seldom cross, so
 *   the answer is the point of the axis nearest to the ray. The shortest link between two
 *   lines is square to both, which gives two equations and the distance along the axis.
 */
import type { Vec2, Vec3 } from "@grafita/core";

export interface Ray {
  readonly origin: Vec3;
  /** Unit vector. */
  readonly direction: Vec3;
}

/** Beyond this the plane is seen edge on and a pixel would be hundreds of metres. */
const FARTHEST = 1e6;

const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

/** Where the ray crosses the horizontal plane at `z`; undefined looking along or away from it. */
export const onPlane = ({ origin, direction }: Ray, z: number): Vec2 | undefined => {
  const t = (z - origin.z) / direction.z;
  if (!Number.isFinite(t) || t <= 0 || t > FARTHEST) return undefined;
  return { x: origin.x + direction.x * t, y: origin.y + direction.y * t };
};

/** How far along the unit `axis` from `base` the ray passes nearest; undefined when parallel. */
export const alongAxis = (ray: Ray, base: Vec3, axis: Vec3): number | undefined => {
  const w = { x: base.x - ray.origin.x, y: base.y - ray.origin.y, z: base.z - ray.origin.z };
  const b = dot(axis, ray.direction);
  const denominator = 1 - b * b;
  if (denominator < 1e-6) return undefined;
  const t = (b * dot(ray.direction, w) - dot(axis, w)) / denominator;
  return Math.abs(t) > FARTHEST ? undefined : t;
};

/** Distance from a point to the ray. */
export const distanceToRay = ({ origin, direction }: Ray, p: Vec3): number => {
  const w = { x: p.x - origin.x, y: p.y - origin.y, z: p.z - origin.z };
  const t = Math.max(0, dot(w, direction));
  return Math.hypot(w.x - direction.x * t, w.y - direction.y * t, w.z - direction.z * t);
};
