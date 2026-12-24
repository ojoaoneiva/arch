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
  /**
   * Seen in projection (design standard: overhead cabinets, what lies under a table, a shaft's
   * X): drawn dashed in plan, hiding nothing and left out of the 3D view.
   */
  readonly dashed?: boolean;
  /** Drawn in plan only, left out of the 3D view (a wardrobe's hangers). */
  readonly planOnly?: boolean;
  /** An open polyline rather than a closed outline (only with `dashed`). */
  readonly open?: boolean;
  /**
   * What the plan sees through the part: "inside" for one the plan cuts open (a wardrobe shows
   * its rod and hangers), filled but hiding nothing; "all" for one not filled at all (a
   * shower's glass over the floor). Absent, the part hides what lies under it.
   */
  readonly see?: "inside" | "all";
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

const ELLIPSE_POINTS = 16;

/** An ellipse centred at (cx, cy) with radii rx, ry, approximated by 16 points. */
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

export const dashed = (part: Part): Part => ({ ...part, dashed: true });

export const seeThrough = (part: Part, see: "inside" | "all"): Part => ({ ...part, see });

/** A dashed straight line from a to b (a shaft's diagonal). */
export const dashedLine = (a: Vec2, b: Vec2): Part => ({
  ring: [a, b],
  z0: 0,
  z1: 0,
  dashed: true,
  open: true,
});

/** Parts turned by `angle` about the origin, then moved to (x, y). */
export const place = (parts: readonly Part[], x: number, y: number, angle = 0): Part[] => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return parts.map((p) => ({
    ...p,
    ring: p.ring.map((q) => vec2(x + q.x * c - q.y * s, y + q.x * s + q.y * c)),
  }));
};

export interface ParamSpec {
  readonly default: number;
  readonly min: number;
  readonly max: number;
}

export interface FurnitureFamily {
  readonly id: string;
  /** Library group, for the library panel. */
  readonly group: "living" | "dining" | "bedroom" | "office" | "bathroom" | "kitchen";
  readonly params: Readonly<Record<string, ParamSpec>>;
  readonly parts: (p: Readonly<Record<string, number>>) => readonly Part[];
}
