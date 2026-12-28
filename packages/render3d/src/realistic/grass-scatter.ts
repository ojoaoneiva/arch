/**
 * Where the grass of the realistic render grows (M5C.17, ADR-059), as plain numbers.
 *
 * Tufts are scattered over the upward faces of the terrain: each triangle gets a share of the
 * tufts by its area, and each tuft a random point inside it. A random point in a triangle
 * comes from two random numbers r, s: if r + s > 1 the point would fall in the mirrored half of
 * the parallelogram, so both are folded back (1 − r, 1 − s); then a + r·(b − a) + s·(c − a).
 *
 * Grass must not poke through the building: the ground is cut into 1 m cells, and a cell under
 * a slab, wall or column that starts less than a hand above the ground gets no grass.
 *
 * The random numbers come from a seeded generator (mulberry32), so the same model always grows
 * the same lawn.
 */
import { materialEntry } from "@grafita/content";
import type { Solid } from "@grafita/views";
import { forEachUpward, upwardArea, type SceneGeometry } from "./realistic-geometry.ts";

/**
 * Whether blades grow on a solid (M9): the terrain, when it is a lawn. Its default is one; a
 * ground cover of the library grows them only if tagged "tufts" (a lawn, not moss or gravel).
 */
export const growsGrass = (solid: Solid): boolean => {
  if (solid.material !== "terrain") return false;
  const id = solid.finish?.texture;
  return id === undefined || (materialEntry(id)?.tags.includes("tufts") ?? false);
};

/** A seeded generator of numbers in [0, 1) (mulberry32). */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
};

const CELL = 1;
const keyOf = (i: number, j: number): string => `${i.toString()},${j.toString()}`;
const cellKey = (x: number, z: number): string => keyOf(Math.floor(x / CELL), Math.floor(z / CELL));

/** The lowest bottom (m) of what stands over each 1 m cell of the ground. */
export type Cover = ReadonlyMap<string, number>;

/** The cover of the building's solids, by the box each one fills in plan. */
export const coverOf = (geometries: readonly SceneGeometry[]): Cover => {
  const cover = new Map<string, number>();
  for (const { positions: p } of geometries) {
    const box = { x0: Infinity, x1: -Infinity, y0: Infinity, z0: Infinity, z1: -Infinity };
    for (let i = 0; i + 2 < p.length; i += 3) {
      const [x, y, z] = [p[i] as number, p[i + 1] as number, p[i + 2] as number];
      Object.assign(box, {
        x0: Math.min(box.x0, x),
        x1: Math.max(box.x1, x),
        y0: Math.min(box.y0, y),
        z0: Math.min(box.z0, z),
        z1: Math.max(box.z1, z),
      });
    }
    markCells(cover, box);
  }
  return cover;
};

const markCells = (
  cover: Map<string, number>,
  box: { x0: number; x1: number; y0: number; z0: number; z1: number },
): void => {
  for (let x = Math.floor(box.x0 / CELL); x <= Math.floor(box.x1 / CELL); x += 1) {
    for (let z = Math.floor(box.z0 / CELL); z <= Math.floor(box.z1 / CELL); z += 1) {
      const key = keyOf(x, z);
      cover.set(key, Math.min(cover.get(key) ?? Infinity, box.y0));
    }
  }
};

/** Whether a point of the ground lies under the building (its cover starts below a hand up). */
export const covered = (cover: Cover, x: number, y: number, z: number): boolean =>
  (cover.get(cellKey(x, z)) ?? Infinity) < y + 0.4;

export interface ScatterOptions {
  /** Tufts per square metre. */
  readonly density: number;
  /** The most tufts in all (the cost of the render stays bounded on a large site). */
  readonly max: number;
  readonly seed: number;
}

/** Faces steeper than about 30° get no grass. */
const UP = 0.85;

/** Five numbers per tuft: x, y, z (m), turn about the vertical (rad) and size (about 1). */
export const TUFT_STRIDE = 5;

/** The tufts of grass on the terrain, five numbers each (TUFT_STRIDE). */
export const scatterGrass = (
  terrains: readonly SceneGeometry[],
  cover: Cover,
  options: ScatterOptions,
): Float32Array => {
  const area = terrains.reduce((sum, t) => sum + upwardArea(t, UP), 0);
  const density = Math.min(options.density, options.max / Math.max(area, 1e-6));
  const random = seededRandom(options.seed);
  const tufts: number[] = [];
  for (const terrain of terrains) {
    forEachUpward(terrain, UP, (a, b, c, triangle) => {
      const count = Math.floor(triangle * density + random());
      for (let k = 0; k < count && tufts.length < options.max * TUFT_STRIDE; k += 1) {
        const [r, s] = folded(random(), random());
        const at = (i: 0 | 1 | 2): number => a[i] + r * (b[i] - a[i]) + s * (c[i] - a[i]);
        const [x, y, z] = [at(0), at(1), at(2)];
        if (covered(cover, x, y, z)) continue;
        tufts.push(x, y, z, random() * Math.PI * 2, 0.7 + random() * 0.6);
      }
    });
  }
  return new Float32Array(tufts);
};

const folded = (r: number, s: number): readonly [number, number] =>
  r + s > 1 ? [1 - r, 1 - s] : [r, s];
