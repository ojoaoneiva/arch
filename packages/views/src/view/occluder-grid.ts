/**
 * The triangles that may hide a point of a section or elevation, indexed so that a sample only
 * meets the few around it (M10.24: a whole furnished building has hundreds of thousands).
 *
 * Two grids: small triangles (a leaf, a tap) in fine cells, large ones (a wall, a slab) in coarse
 * cells, so neither a dense plant nor a long wall fills the cells of the other. Triangles seen
 * edge-on hide nothing and are left out. Each cell is searched front to back.
 */
import type { Point3 } from "./section-frame.ts";

export type Tri = readonly [Point3, Point3, Point3];

/** A triangle as depth planes: inside when both weights and their rest are not negative. */
interface Plane {
  readonly near: number;
  readonly s: number;
  readonly z: number;
  readonly l1s: number;
  readonly l1z: number;
  readonly l2s: number;
  readonly l2z: number;
  readonly t: number;
  readonly dt1: number;
  readonly dt2: number;
}

interface Grid {
  readonly size: number;
  readonly cells: Map<number, Plane[]>;
}

const FINE = 100;
const COARSE = 1000;
const INSIDE = -1e-6;
/** Cells per row of the key: a drawing of ±400 km at the fine size stays unique and exact. */
const ROW = 2 ** 23;

const key = (i: number, j: number): number => i * ROW + j;

const planeOf = ([a, b, c]: Tri): Plane | undefined => {
  const det = (b.z - c.z) * (a.s - c.s) + (c.s - b.s) * (a.z - c.z);
  if (Math.abs(det) < 1e-9) return undefined;
  return {
    near: Math.min(a.t, b.t, c.t),
    s: c.s,
    z: c.z,
    l1s: (b.z - c.z) / det,
    l1z: (c.s - b.s) / det,
    l2s: (c.z - a.z) / det,
    l2z: (a.s - c.s) / det,
    t: c.t,
    dt1: a.t - c.t,
    dt2: b.t - c.t,
  };
};

const covers = (plane: Plane, p: Point3, slack: number): boolean => {
  const s = p.s - plane.s;
  const z = p.z - plane.z;
  const l1 = plane.l1s * s + plane.l1z * z;
  const l2 = plane.l2s * s + plane.l2z * z;
  if (l1 < INSIDE || l2 < INSIDE || 1 - l1 - l2 < INSIDE) return false;
  return plane.t + l1 * plane.dt1 + l2 * plane.dt2 < p.t - slack;
};

const place = (grid: Grid, [a, b, c]: Tri, plane: Plane): void => {
  const { size, cells } = grid;
  const i1 = Math.floor(Math.max(a.s, b.s, c.s) / size);
  const j0 = Math.floor(Math.min(a.z, b.z, c.z) / size);
  const j1 = Math.floor(Math.max(a.z, b.z, c.z) / size);
  for (let i = Math.floor(Math.min(a.s, b.s, c.s) / size); i <= i1; i += 1)
    for (let j = j0; j <= j1; j += 1) {
      const cell = cells.get(key(i, j));
      if (cell === undefined) cells.set(key(i, j), [plane]);
      else cell.push(plane);
    }
};

const extent = ([a, b, c]: Tri): number =>
  Math.max(
    Math.max(a.s, b.s, c.s) - Math.min(a.s, b.s, c.s),
    Math.max(a.z, b.z, c.z) - Math.min(a.z, b.z, c.z),
  );

const gridOf = (size: number): Grid => ({ size, cells: new Map<number, Plane[]>() });

const search = (grid: Grid, p: Point3, slack: number): Plane | undefined => {
  const cell = grid.cells.get(key(Math.floor(p.s / grid.size), Math.floor(p.z / grid.size)));
  if (cell === undefined) return undefined;
  for (const plane of cell) {
    if (plane.near >= p.t - slack) return undefined;
    if (covers(plane, p, slack)) return plane;
  }
  return undefined;
};

/** Whether some triangle stands in front of a point by more than `slack`. */
export const createOccluderGrid = (
  triangles: readonly Tri[],
): ((p: Point3, slack: number) => boolean) => {
  const fine = gridOf(FINE);
  const coarse = gridOf(COARSE);
  for (const tri of triangles) {
    const plane = planeOf(tri);
    if (plane !== undefined) place(extent(tri) > 2 * FINE ? coarse : fine, tri, plane);
  }
  for (const { cells } of [fine, coarse])
    for (const cell of cells.values()) cell.sort((a, b) => a.near - b.near);
  // The samples of an edge follow each other: what hid the last one usually hides the next.
  let last: Plane | undefined;
  return (p, slack) => {
    if (last !== undefined && covers(last, p, slack)) return true;
    last = search(coarse, p, slack) ?? search(fine, p, slack);
    return last !== undefined;
  };
};
