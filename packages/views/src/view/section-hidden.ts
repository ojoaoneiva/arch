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
import type { Point3 } from "./section-frame.ts";

type Tri = readonly [Point3, Point3, Point3];

const CELL = 500;
const EPS = 2;
const STEP = 10;
const MAX_SAMPLES = 400;

export interface Occluders {
  readonly hidden: (p: Point3) => boolean;
}

const cellKey = (i: number, j: number): string => `${String(i)}:${String(j)}`;

/** Depth of the triangle at (s, z), or undefined when the point is outside it. */
const depthAt = (tri: Tri, s: number, z: number): number | undefined => {
  const [a, b, c] = tri;
  const det = (b.z - c.z) * (a.s - c.s) + (c.s - b.s) * (a.z - c.z);
  if (Math.abs(det) < 1e-9) return undefined;
  const l1 = ((b.z - c.z) * (s - c.s) + (c.s - b.s) * (z - c.z)) / det;
  const l2 = ((c.z - a.z) * (s - c.s) + (a.s - c.s) * (z - c.z)) / det;
  const l3 = 1 - l1 - l2;
  if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) return undefined;
  return l1 * a.t + l2 * b.t + l3 * c.t;
};

/** The cells a box from (s0, z0) to (s1, z1) spans. */
const cellsOf = (s0: number, s1: number, z0: number, z1: number): string[] => {
  const keys: string[] = [];
  for (let i = Math.floor(s0 / CELL); i <= Math.floor(s1 / CELL); i += 1)
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j += 1)
      keys.push(cellKey(i, j));
  return keys;
};

const put = <T>(grid: Map<string, T[]>, keys: readonly string[], item: T): void => {
  for (const k of keys) {
    const cell = grid.get(k);
    if (cell === undefined) grid.set(k, [item]);
    else cell.push(item);
  }
};

const ringCells = (ring: readonly Vec2[]): string[] => {
  const xs = ring.map((p) => p.x);
  const ys = ring.map((p) => p.y);
  return cellsOf(Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys));
};

/**
 * Triangles and cut rings are both kept in a grid of cells (M5C.10: a whole building has
 * hundreds of cut rings, and testing every one at every sample took seconds per section).
 */
interface Indexed {
  readonly tri: Tri;
  /** The triangle's nearest depth: a cell is searched front to back and stops past it. */
  readonly near: number;
}

const triangleGrid = (triangles: readonly Tri[]): Map<string, Indexed[]> => {
  const grid = new Map<string, Indexed[]>();
  for (const tri of triangles) {
    const ss = tri.map((p) => p.s);
    const zs = tri.map((p) => p.z);
    const item = { tri, near: Math.min(...tri.map((p) => p.t)) };
    put(grid, cellsOf(Math.min(...ss), Math.max(...ss), Math.min(...zs), Math.max(...zs)), item);
  }
  for (const cell of grid.values()) cell.sort((a, b) => a.near - b.near);
  return grid;
};

/** Whether a triangle of the cell lies in front of p, nearest first. */
const covered = (cell: readonly Indexed[], p: Point3): boolean => {
  for (const { tri, near } of cell) {
    if (near >= p.t - EPS) return false;
    const depth = depthAt(tri, p.s, p.z);
    if (depth !== undefined && depth < p.t - EPS) return true;
  }
  return false;
};

export const createOccluders = (triangles: readonly Tri[], cuts: readonly Vec2[][]): Occluders => {
  const grid = triangleGrid(triangles);
  const rings = new Map<string, Vec2[][]>();
  for (const ring of cuts) put(rings, ringCells(ring), ring);
  return {
    hidden: (p) => {
      const key = cellKey(Math.floor(p.s / CELL), Math.floor(p.z / CELL));
      const inCut = (ring: Vec2[]) => pointInRing({ x: p.s, y: p.z }, ring);
      if (p.t > EPS && (rings.get(key) ?? []).some(inCut)) return true;
      return covered(grid.get(key) ?? [], p);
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
