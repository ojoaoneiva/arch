/**
 * What the pointer meets in the 3D view (M10.6, ADR-068), in model millimetres with Z up, the
 * same for both engines: the element hit, on which level, where and facing where; and the ray
 * itself, for tools that look for a point on a plane or on an axis.
 */
import type { ElementId, LevelId, Vec3 } from "@grafita/core";

export interface Hit3d {
  readonly source: ElementId;
  /** The level of the copy hit: a pavimento tipo draws one element on many. */
  readonly level: LevelId | undefined;
  readonly point: Vec3;
  /** Unit direction the face looks to, towards the viewer. */
  readonly normal: Vec3;
}

export interface Ray3d {
  readonly origin: Vec3;
  /** Unit vector. */
  readonly direction: Vec3;
  /** Millimetres one CSS pixel covers at `d` mm from the origin: `pixel + spread · d`. */
  readonly pixel: number;
  readonly spread: number;
}

/** Millimetres per CSS pixel at a point of the view. */
export const pixelAt = (ray: Ray3d, point: Vec3): number => {
  const { origin: o } = ray;
  return ray.pixel + ray.spread * Math.hypot(point.x - o.x, point.y - o.y, point.z - o.z);
};
