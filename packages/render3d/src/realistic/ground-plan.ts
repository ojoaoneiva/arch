/**
 * Where the ground around the model lies (M5C.16, M11.12): just under the lowest solid, pools
 * aside, which are dug in it, and open where they are.
 */
import type { Vec2 } from "@grafita/core";
import { triangulate } from "@grafita/geometry";
import type { Solid } from "@grafita/views";

export interface GroundPlan {
  /** Model millimetres. */
  readonly height: number;
  readonly openings: readonly (readonly Vec2[])[];
}

/** So a terrain or a floor at the same height wins. */
const UNDER = 30;

export const groundPlan = (solids: readonly Solid[]): GroundPlan => {
  const pools = solids.filter((s) => s.water !== undefined);
  const dug = new Set(pools.map((s) => s.source));
  let low = Infinity;
  for (const { source, mesh } of solids) {
    if (dug.has(source)) continue;
    for (let i = 2; i < mesh.positions.length; i += 3) low = Math.min(low, mesh.positions[i] ?? 0);
  }
  const height = (Number.isFinite(low) ? low : 0) - UNDER;
  return {
    height,
    openings: pools.flatMap((s) => (s.water === undefined ? [] : [s.water.opening])),
  };
};

export interface GroundDisc {
  readonly points: readonly Vec2[];
  readonly triangles: ReturnType<typeof triangulate>;
}

/** A disc around the origin without the openings: points (mm) and triangles. */
export const groundDisc = (
  radius: number,
  openings: GroundPlan["openings"],
  sides = 96,
): GroundDisc => {
  const disc = Array.from({ length: sides }, (_, i): Vec2 => {
    const angle = (2 * Math.PI * i) / sides;
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
  });
  return { points: [disc, ...openings].flat(), triangles: triangulate(disc, openings) };
};
