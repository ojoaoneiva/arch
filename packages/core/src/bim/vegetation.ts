/**
 * Vegetation (M5C.17, ADR-059): a tree or a bush placed by a point. The model keeps only what
 * a designer chooses (the species, the height, the canopy's width and a seed that picks one of
 * its shapes); the plan symbol, the simple 3D volume and the realistic tree of the render are
 * derived from it (views and render3d packages, rule 3).
 */
import { z } from "zod";
import type { ElementDefinition } from "../registry/registry.ts";
import type { Vec2 } from "../vector.ts";
import { angleSchema, lengthSchema, pointSchema } from "../elements/plan-geometry.ts";
import { placedTransform } from "./structure.ts";

export const VEGETATION = "vegetation";
/**
 * The library's species (ADR-059): broadleaf trees, a slender one, a conifer and a bush; the
 * ipês in bloom, yellow and purple (M8).
 */
export const VEGETATION_SPECIES = [
  "oak",
  "ash",
  "aspen",
  "pine",
  "bush",
  "ipe-yellow",
  "ipe-purple",
] as const;
export type VegetationSpecies = (typeof VEGETATION_SPECIES)[number];

export interface VegetationProps {
  readonly position: Vec2;
  readonly rotation: number;
  readonly species: VegetationSpecies;
  /** From the ground to the top of the canopy, in mm. */
  readonly height: number;
  /** The canopy's diameter seen in plan, in mm. */
  readonly canopy: number;
  /** Picks one shape of the species; the same seed always grows the same tree. */
  readonly seed: number;
  /** The ground under it, relative to the level (a tree on the terrain stands on it). */
  readonly baseOffset: number;
}

export const DEFAULT_VEGETATION: Omit<VegetationProps, "position"> = {
  rotation: 0,
  species: "oak",
  height: 6000,
  canopy: 5000,
  seed: 1,
  baseOffset: 0,
};

/** Usual sizes of each species, for a new placement. */
export const SPECIES_SIZE: Readonly<Record<VegetationSpecies, { height: number; canopy: number }>> =
  {
    oak: { height: 7000, canopy: 6000 },
    ash: { height: 8000, canopy: 5000 },
    aspen: { height: 9000, canopy: 3500 },
    pine: { height: 10_000, canopy: 4000 },
    bush: { height: 1200, canopy: 1500 },
    "ipe-yellow": { height: 8000, canopy: 7000 },
    "ipe-purple": { height: 9000, canopy: 7500 },
  };

export const vegetationSchema = z.object({
  position: pointSchema,
  rotation: angleSchema,
  species: z.enum(VEGETATION_SPECIES),
  height: lengthSchema.max(60_000),
  canopy: lengthSchema.max(60_000),
  seed: z.number().int().min(0).max(1_000_000),
  baseOffset: z.number().min(-100_000).max(100_000),
});

export const vegetationDefinition: ElementDefinition = {
  kind: VEGETATION,
  schema: vegetationSchema,
  transform: (props, m) =>
    placedTransform(props as unknown as VegetationProps, m) as unknown as Readonly<
      Record<string, unknown>
    >,
};
