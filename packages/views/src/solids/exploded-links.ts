/**
 * Pavimentos explodidos (M10.28): thin upright lines from the corners of each level down to the
 * one below, so the eye puts the building back together. Only what is built counts: the lot
 * and the plants reach further than the walls.
 */
import type { LevelId, Vec3 } from "@grafita/core";
import type { Solid, SolidMaterial } from "./solid.ts";

export type Link = readonly [Vec3, Vec3];

const BUILT: ReadonlySet<SolidMaterial> = new Set(["wall", "slab", "structure"]);

/** The building's corner towards each diagonal of the plan: always one of its own points. */
const DIAGONALS = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
] as const;

interface Storey {
  bottom: number;
  top: number;
  readonly corners: { x: number; y: number; reach: number }[];
}

const newStorey = (): Storey => ({
  bottom: Infinity,
  top: -Infinity,
  corners: DIAGONALS.map(() => ({ x: 0, y: 0, reach: -Infinity })),
});

const widen = (storey: Storey, positions: readonly number[]): void => {
  for (let i = 0; i + 2 < positions.length; i += 3) {
    const [x, y, z] = positions.slice(i, i + 3) as [number, number, number];
    Object.assign(storey, {
      bottom: Math.min(storey.bottom, z),
      top: Math.max(storey.top, z),
    });
    DIAGONALS.forEach((d, k) => {
      const reach = x * d.x + y * d.y;
      if (reach > (storey.corners[k]?.reach ?? Infinity))
        storey.corners.splice(k, 1, { x, y, reach });
    });
  }
};

export const explodedLinks = (solids: readonly Solid[]): readonly Link[] => {
  const storeys = new Map<LevelId, Storey>();
  for (const { level, material, mesh } of solids) {
    if (level === undefined || !BUILT.has(material)) continue;
    const storey = storeys.get(level) ?? newStorey();
    widen(storey, mesh.positions);
    storeys.set(level, storey);
  }
  const sorted = [...storeys.values()].sort((a, b) => a.bottom - b.bottom);
  return sorted.slice(1).flatMap((upper, i) => {
    const below = sorted[i] as Storey;
    if (upper.bottom <= below.top) return [];
    return upper.corners.map(({ x, y }): Link => [
      { x, y, z: below.top },
      { x, y, z: upper.bottom },
    ]);
  });
};
