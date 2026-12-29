/**
 * The terrain (M5.1, ADR-028): the lot boundary, an optional setback drawn inside it, and the
 * spot elevations (pontos cotados) the topographic surface is triangulated from. The surface,
 * its contour lines and its mesh are derived in `views`; the model keeps only what was measured.
 * Spot `z` is in millimetres above the terrain's level (drawn on the ground level: its 0,00).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import { applyAffine } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { coordinateSchema, mapPoints, pointSchema } from "../elements/plan-geometry.ts";
import { plainText } from "../views/view-schemas.ts";

export const TERRAIN = "terrain";
export const TERRAIN_MAX_POINTS = 5000;
export const TERRAIN_MAX_BOUNDARY = 500;

export interface SpotElevation {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface TerrainProps {
  readonly boundary: readonly Vec2[];
  readonly points: readonly SpotElevation[];
  /** Height between contour lines; every fifth one is a major contour. */
  readonly interval: number;
  /** Setback drawn inside the boundary; 0 draws none. */
  readonly setback: number;
  /** What covers the ground in 3D (M9): a library material id, a lawn by default. */
  readonly cover?: string | undefined;
}

export const TERRAIN_DEFAULTS = { interval: 500, setback: 0 } as const;

const spotSchema = z.object({ x: coordinateSchema, y: coordinateSchema, z: coordinateSchema });

export const terrainSchema = z.object({
  boundary: z.array(pointSchema).min(3).max(TERRAIN_MAX_BOUNDARY),
  points: z.array(spotSchema).max(TERRAIN_MAX_POINTS),
  interval: z.number().min(10).max(100_000),
  setback: z.number().min(0).max(100_000),
  cover: plainText(48).optional(),
});

export const terrainDefinition: ElementDefinition = {
  kind: TERRAIN,
  schema: terrainSchema,
  transform: (props, m) => {
    const p = props as unknown as TerrainProps;
    return {
      ...p,
      boundary: mapPoints(p.boundary, m),
      points: p.points.map((s) => ({ ...applyAffine(m, s), z: s.z })),
    };
  },
};
