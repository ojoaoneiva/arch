/**
 * Building blocks of furniture families (M2.10): a part is a plan outline extruded between two
 * heights, in the family's own coordinates (mm, origin at the insertion point, front towards
 * +y). The plan shows what is seen from above and the 3D view extrudes the same parts, so both
 * always agree (decided 2026-12-22).
 */
import { vec2, type Vec2 } from "@grafita/core";

export interface Part {
  readonly ring: readonly Vec2[];
  readonly z0: number;
  readonly z1: number;
  /** A secondary line in plan (a cushion, a pillow): drawn thin. */
  readonly detail?: boolean;
}

/** A rectangle from (x, y) with size w × d, from height z0 up to z0 + h. */
export const box = (
  x: number,
  y: number,
  size: { w: number; d: number },
  z: { z0: number; h: number },
): Part => ({
  ring: [vec2(x, y), vec2(x + size.w, y), vec2(x + size.w, y + size.d), vec2(x, y + size.d)],
  z0: z.z0,
  z1: z.z0 + z.h,
});

const ELLIPSE_POINTS = 24;

/** An ellipse centred at (cx, cy) with radii rx, ry, approximated by 24 points. */
export const oval = (
  cx: number,
  cy: number,
  r: { rx: number; ry: number },
  z: { z0: number; h: number },
): Part => ({
  ring: Array.from({ length: ELLIPSE_POINTS }, (_, i) => {
    const t = (2 * Math.PI * i) / ELLIPSE_POINTS;
    return vec2(cx + r.rx * Math.cos(t), cy + r.ry * Math.sin(t));
  }),
  z0: z.z0,
  z1: z.z0 + z.h,
});

export const disc = (cx: number, cy: number, radius: number, z: { z0: number; h: number }): Part =>
  oval(cx, cy, { rx: radius, ry: radius }, z);

export const detail = (part: Part): Part => ({ ...part, detail: true });

/** Parts turned by `angle` about the origin, then moved to (x, y). */
export const place = (parts: readonly Part[], x: number, y: number, angle = 0): Part[] => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return parts.map((p) => ({
    ...p,
    ring: p.ring.map((q) => vec2(x + q.x * c - q.y * s, y + q.x * s + q.y * c)),
  }));
};
