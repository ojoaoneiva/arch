/**
 * What a walking camera stands on and bumps into (M7.1), in model millimetres with Z up.
 *
 * Geometry notes:
 * - Every triangle of the derived solids is sorted by its normal. One that faces up (normal z
 *   above 0.5, slopes under 60°) is a **floor**: slabs, stair treads, ramps, terrain. One that is
 *   nearly vertical is an **obstacle**: walls, glass, furniture sides, slab edges.
 * - The triangles go into a grid of 1 m cells in plan, so a query only looks at the few cells it
 *   crosses instead of the whole model.
 * - The floor under a point is a vertical ray: the triangle that contains the point in plan,
 *   and the height of its plane there. The highest one under a given height wins.
 * - Bumping is a segment against triangles (Möller–Trumbore): the segment from where the body is
 *   to where it would be, stretched by the body radius, at a given height.
 */
import type { ElementId, Vec3 } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { boundsOf, type Bounds } from "../scene/camera-math.ts";

const CELL = 1000;
/** A triangle whose normal z is above this is walked on; below it in magnitude, it blocks. */
const FLOOR_NZ = 0.5;
const EPSILON = 1e-9;

export interface CollisionOptions {
  /** Elements walked through (door leaves): their solids neither block nor carry. */
  readonly passable?: ReadonlySet<ElementId>;
}

export interface Hit {
  /** Fraction of the segment where it hits, 0 to 1. */
  readonly t: number;
  /** The triangle's horizontal normal (unit), to slide along it. */
  readonly normal: { readonly x: number; readonly y: number };
}

export interface CollisionWorld {
  /** The highest floor at (x, y) at or below `top`; undefined over nothing. */
  readonly floorBelow: (x: number, y: number, top: number) => number | undefined;
  /** The first obstacle on the horizontal segment from `from` to `to` (same z). */
  readonly blocked: (from: Vec3, to: Vec3) => Hit | undefined;
  readonly triangles: number;
  /** The building without terrain and plants, where a walk from outside starts in front of. */
  readonly building: Bounds | undefined;
}

/** Nine coordinates per triangle. */
type Triangles = number[];
type Grid = Map<number, number[]>;

const cellKey = (i: number, j: number): number => i * 100003 + j;

const insert = (grid: Grid, t: number, box: readonly [number, number, number, number]): void => {
  const [i0, j0, i1, j1] = box.map((v) => Math.floor(v / CELL)) as [number, number, number, number];
  for (let i = i0; i <= i1; i++) {
    for (let j = j0; j <= j1; j++) {
      const key = cellKey(i, j);
      const list = grid.get(key);
      if (list === undefined) grid.set(key, [t]);
      else list.push(t);
    }
  }
};

const normalZ = (p: Triangles, t: number): number => {
  const ux = (p[t + 3] as number) - (p[t] as number);
  const uy = (p[t + 4] as number) - (p[t + 1] as number);
  const uz = (p[t + 5] as number) - (p[t + 2] as number);
  const vx = (p[t + 6] as number) - (p[t] as number);
  const vy = (p[t + 7] as number) - (p[t + 1] as number);
  const vz = (p[t + 8] as number) - (p[t + 2] as number);
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz);
  return length < EPSILON ? Number.NaN : nz / length;
};

const planBox = (p: Triangles, t: number): [number, number, number, number] => {
  const xs = [p[t] as number, p[t + 3] as number, p[t + 6] as number];
  const ys = [p[t + 1] as number, p[t + 4] as number, p[t + 7] as number];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

const copyTriangle = (target: Triangles, solid: Solid, k: number): void => {
  const { positions, indices } = solid.mesh;
  for (let c = 0; c < 3; c++) {
    const v = (indices[k + c] as number) * 3;
    target.push(positions[v] as number, positions[v + 1] as number, positions[v + 2] as number);
  }
};

const walksOn = (solid: Solid, options: CollisionOptions): boolean =>
  solid.material !== "vegetation" &&
  solid.material !== "water" &&
  solid.skin !== true &&
  options.passable?.has(solid.source) !== true;

interface Sorted {
  readonly points: Triangles;
  readonly floors: Grid;
  readonly walls: Grid;
}

const sortTriangles = (solids: readonly Solid[], options: CollisionOptions): Sorted => {
  const sorted: Sorted = { points: [], floors: new Map(), walls: new Map() };
  for (const solid of solids.filter((s) => walksOn(s, options))) {
    for (let k = 0; k < solid.mesh.indices.length; k += 3) {
      const t = sorted.points.length;
      copyTriangle(sorted.points, solid, k);
      const nz = normalZ(sorted.points, t);
      if (Number.isNaN(nz) || nz < -FLOOR_NZ) continue;
      insert(nz > FLOOR_NZ ? sorted.floors : sorted.walls, t, planBox(sorted.points, t));
    }
  }
  return sorted;
};

/** Height of the triangle's plane at (x, y) if (x, y) is inside it in plan. */
const heightAt = (p: Triangles, t: number, x: number, y: number): number | undefined => {
  const ax = p[t] as number;
  const ay = p[t + 1] as number;
  const v0x = (p[t + 3] as number) - ax;
  const v0y = (p[t + 4] as number) - ay;
  const v1x = (p[t + 6] as number) - ax;
  const v1y = (p[t + 7] as number) - ay;
  const det = v0x * v1y - v1x * v0y;
  const u = ((x - ax) * v1y - v1x * (y - ay)) / det;
  const v = (v0x * (y - ay) - (x - ax) * v0y) / det;
  if (u < -EPSILON || v < -EPSILON || u + v > 1 + EPSILON) return undefined;
  const az = p[t + 2] as number;
  return az + u * ((p[t + 5] as number) - az) + v * ((p[t + 8] as number) - az);
};

const floorBelowIn =
  (sorted: Sorted) =>
  (x: number, y: number, top: number): number | undefined => {
    const list = sorted.floors.get(cellKey(Math.floor(x / CELL), Math.floor(y / CELL))) ?? [];
    let best: number | undefined;
    for (const t of list) {
      const z = heightAt(sorted.points, t, x, y);
      if (z !== undefined && z <= top && (best === undefined || z > best)) best = z;
    }
    return best;
  };

/** Möller–Trumbore: where the segment origin + s·direction (s in 0..1) meets the triangle. */
const segmentHit = (p: Triangles, t: number, from: Vec3, d: Vec3): number | undefined => {
  const ax = p[t] as number;
  const ay = p[t + 1] as number;
  const az = p[t + 2] as number;
  const e1 = [(p[t + 3] as number) - ax, (p[t + 4] as number) - ay, (p[t + 5] as number) - az];
  const e2 = [(p[t + 6] as number) - ax, (p[t + 7] as number) - ay, (p[t + 8] as number) - az];
  const [e1x, e1y, e1z] = e1 as [number, number, number];
  const [e2x, e2y, e2z] = e2 as [number, number, number];
  const hx = d.y * e2z - d.z * e2y;
  const hy = d.z * e2x - d.x * e2z;
  const hz = d.x * e2y - d.y * e2x;
  const det = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) < EPSILON) return undefined;
  const sx = from.x - ax;
  const sy = from.y - ay;
  const sz = from.z - az;
  const u = (sx * hx + sy * hy + sz * hz) / det;
  const qx = sy * e1z - sz * e1y;
  const qy = sz * e1x - sx * e1z;
  const qz = sx * e1y - sy * e1x;
  const v = (d.x * qx + d.y * qy + d.z * qz) / det;
  const s = (e2x * qx + e2y * qy + e2z * qz) / det;
  return u < 0 || v < 0 || u + v > 1 || s < 0 || s > 1 ? undefined : s;
};

const horizontalNormal = (p: Triangles, t: number): { x: number; y: number } => {
  const ux = (p[t + 3] as number) - (p[t] as number);
  const uy = (p[t + 4] as number) - (p[t + 1] as number);
  const uz = (p[t + 5] as number) - (p[t + 2] as number);
  const vx = (p[t + 6] as number) - (p[t] as number);
  const vy = (p[t + 7] as number) - (p[t + 1] as number);
  const vz = (p[t + 8] as number) - (p[t + 2] as number);
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const length = Math.hypot(nx, ny);
  return length < EPSILON ? { x: 0, y: 0 } : { x: nx / length, y: ny / length };
};

const cellsAlong = (from: Vec3, to: Vec3): Set<number> => {
  const keys = new Set<number>();
  const i0 = Math.floor(Math.min(from.x, to.x) / CELL);
  const i1 = Math.floor(Math.max(from.x, to.x) / CELL);
  const j0 = Math.floor(Math.min(from.y, to.y) / CELL);
  const j1 = Math.floor(Math.max(from.y, to.y) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) keys.add(cellKey(i, j));
  return keys;
};

const blockedIn =
  (sorted: Sorted) =>
  (from: Vec3, to: Vec3): Hit | undefined => {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const seen = new Set<number>();
    let best: Hit | undefined;
    for (const key of cellsAlong(from, to)) {
      for (const t of sorted.walls.get(key) ?? []) {
        if (seen.has(t)) continue;
        seen.add(t);
        const s = segmentHit(sorted.points, t, from, d);
        if (s !== undefined && (best === undefined || s < best.t))
          best = { t: s, normal: horizontalNormal(sorted.points, t) };
      }
    }
    return best;
  };

export const collisionWorld = (
  solids: readonly Solid[],
  options: CollisionOptions = {},
): CollisionWorld => {
  const sorted = sortTriangles(solids, options);
  return {
    floorBelow: floorBelowIn(sorted),
    blocked: blockedIn(sorted),
    triangles: sorted.points.length / 9,
    building: boundsOf(
      solids.filter((s) => s.material !== "terrain" && s.material !== "vegetation"),
    ),
  };
};
