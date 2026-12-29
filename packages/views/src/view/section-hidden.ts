/**
 * Hidden lines of a section or elevation (M3.1). Projected faces become occluder triangles in
 * the drawing plane with their depth; an edge is drawn only where nothing nearer covers it.
 *
 * How: each edge is sampled every few millimetres; a sample is hidden when a triangle covers
 * its (s, z) with a smaller depth at that point, or when it lies inside a cut ring (the cut face
 * stands at depth 0, in front of everything). Visible samples join into segments. A grid of
 * cells keeps the triangle lookup local. It is exact to the sampling step (about 0.2 mm at 1:50).
 */
import type { Vec2 } from "@grafita/core";
import { pointInRing } from "@grafita/geometry";
import { createOccluderGrid, type Tri } from "./occluder-grid.ts";
import type { Point3 } from "./section-frame.ts";

const CELL = 500;
const EPS = 2;
const STEP = 10;
const MAX_SAMPLES = 400;

export interface Occluders {
  readonly hidden: (p: Point3) => boolean;
}

/** One number per cell: exact for any drawing a project can hold. */
const cellKey = (i: number, j: number): number => i * 2 ** 23 + j;

/** The cells a box from (s0, z0) to (s1, z1) spans. */
const cellsOf = (s0: number, s1: number, z0: number, z1: number): number[] => {
  const keys: number[] = [];
  for (let i = Math.floor(s0 / CELL); i <= Math.floor(s1 / CELL); i += 1)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j += 1)
      keys.push(cellKey(i, j));
  return keys;
};

const put = <T>(grid: Map<number, T[]>, keys: readonly number[], item: T): void => {
  for (const k of keys) {
    const cell = grid.get(k);
    if (cell === undefined) grid.set(k, [item]);
    else cell.push(item);
  }
};

const ringCells = (ring: readonly Vec2[]): number[] => {
  const xs = ring.map((p) => p.x);
  const ys = ring.map((p) => p.y);
  return cellsOf(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
};

/** `squeeze`: how much depths shrank at a depth (a perspective section); 1 when absent. */
export const createOccluders = (
  triangles: readonly Tri[],
  cuts: readonly Vec2[][],
  squeeze: (t: number) => number = () => 1,
): Occluders => {
  const covered = createOccluderGrid(triangles);
  // Cut rings too are kept in cells (M5C.10): a whole building has hundreds of them.
  const rings = new Map<number, Vec2[][]>();
  for (const ring of cuts) put(rings, ringCells(ring), ring);
  return {
    hidden: (p) => {
      const slack = EPS * squeeze(p.t);
      if (covered(p, slack)) return true;
      if (p.t <= slack) return false;
      const near = rings.get(cellKey(Math.floor(p.s / CELL), Math.floor(p.z / CELL)));
      if (near === undefined) return false;
      const at = { x: p.s, y: p.z };
      return near.some((ring) => pointInRing(at, ring));
    },
  };
};

/** The visible stretches of the edge p -> q, as drawing segments. */
export const visibleParts = (p: Point3, q: Point3, occluders: Occluders): [Vec2, Vec2][] => {
  const length = Math.hypot(q.s - p.s, q.z - p.z);
  const n = Math.min(MAX_SAMPLES, Math.max(2, Math.ceil(length / STEP)));
  const at = (i: number): Point3 => {
    const k = i / n;
    return { s: p.s + (q.s - p.s) * k, z: p.z + (q.z - p.z) * k, t: p.t + (q.t - p.t) * k };
  };
  const parts: [Vec2, Vec2][] = [];
  let start: number | undefined;
  for (let i = 0; i <= n; i += 1) {
    const visible = !occluders.hidden(at(i));
    if (visible && start === undefined) start = i;
    if ((!visible || i === n) && start !== undefined) {
      const end = visible ? i : i - 1;
      if (end > start) {
        const a = at(start);
        const b = at(end);
        parts.push([
          { x: a.s, y: a.z },
          { x: b.s, y: b.z },
        ]);
      }
      start = undefined;
    }
  }
  return parts;
};
