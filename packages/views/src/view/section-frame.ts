/**
 * The frame of a section or elevation (M3.1). The view looks to the left of its line a -> b:
 * `d` is that direction and `u` (along the line) is the viewer's right, so a model point maps
 * to the drawing as (s, z), with s measured along the line and z the height, and to a depth t
 * in front of the viewer. A section cuts at t = 0; both see as far as t = depth.
 */
import type { Vec2, ViewLine } from "@grafita/core";

export interface Point3 {
  readonly s: number;
  readonly z: number;
  /** Depth: distance in front of the line, in the looking direction. */
  readonly t: number;
}

export interface SectionFrame {
  readonly project: (x: number, y: number, z: number) => Point3;
}

export const sectionFrame = (line: ViewLine): SectionFrame => {
  const length = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
  const u: Vec2 = { x: (line.b.x - line.a.x) / length, y: (line.b.y - line.a.y) / length };
  const d: Vec2 = { x: -u.y, y: u.x };
  return {
    project: (x, y, z) => {
      const rx = x - line.a.x;
      const ry = y - line.a.y;
      return { s: rx * u.x + ry * u.y, z, t: rx * d.x + ry * d.y };
    },
  };
};

/** The point where the edge p -> q crosses depth t (t between their depths). */
export const atDepth = (p: Point3, q: Point3, t: number): Point3 => {
  const k = (t - p.t) / (q.t - p.t);
  return { s: p.s + (q.s - p.s) * k, z: p.z + (q.z - p.z) * k, t };
};

/** The polygon kept where depth lies within [near, far] (Sutherland-Hodgman, two planes). */
export const clipDepth = (polygon: readonly Point3[], near: number, far: number): Point3[] => {
  const clip = (points: readonly Point3[], keep: (p: Point3) => boolean, t: number): Point3[] => {
    const out: Point3[] = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length] as Point3;
      if (keep(p)) out.push(p);
      if (keep(p) !== keep(q)) out.push(atDepth(p, q, t));
    });
    return out;
  };
  return clip(
    clip(polygon, (p) => p.t >= near, near),
    (p) => p.t <= far,
    far,
  );
};
