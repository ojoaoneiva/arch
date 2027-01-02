/**
 * The surfaces of the realistic render (M5C.18, ADR-059): one procedural recipe per solid
 * material (surface-pixels.ts makes its textures). The colour comes from the realistic palette
 * or the library finish and multiplies the greys of the texture, so the recipe only adds grain.
 */
import type { SolidMaterial } from "@grafita/views";
import type { SurfaceRecipe } from "./surface-pixels.ts";

/** Plaster walls: fine, soft and matte. */
const PLASTER: SurfaceRecipe = {
  tones: [236, 255],
  roughness: [0.95, 0.82],
  bump: 0.08,
  grain: 32,
  stretch: 1,
  size: 1.5,
};

/** Exposed concrete: coarser and greyer, with pores. */
const CONCRETE: SurfaceRecipe = {
  tones: [196, 250],
  roughness: [0.95, 0.78],
  bump: 0.35,
  grain: 24,
  stretch: 1,
  size: 2,
};

/** Wooden boards: long grain, shifted joints, a satin finish. */
const BOARDS: SurfaceRecipe = {
  tones: [150, 255],
  roughness: [0.6, 0.38],
  bump: 0.8,
  grain: 16,
  stretch: 10,
  joints: { across: 8, along: 2, width: 0.008 },
  size: 1.6,
};

/** Painted ceiling: almost flat. */
const CEILING: SurfaceRecipe = { ...PLASTER, tones: [238, 255], bump: 0.2 };

/** Metal frames: smooth, a little metallic. */
const METAL: SurfaceRecipe = {
  tones: [215, 255],
  roughness: [0.5, 0.32],
  bump: 0.1,
  grain: 8,
  stretch: 4,
  size: 1,
  metalness: 0.5,
};

/** Furniture: woven fabric and laminate read alike at the distance of a render. */
const FABRIC: SurfaceRecipe = {
  tones: [196, 255],
  roughness: [0.9, 0.7],
  bump: 0.7,
  grain: 64,
  stretch: 1,
  size: 0.5,
};

/** Lawn seen from afar (the blades of realistic-grass add the near detail). */
const LAWN: SurfaceRecipe = {
  tones: [120, 255],
  roughness: [1, 0.9],
  bump: 1.8,
  grain: 40,
  stretch: 1,
  size: 3,
};

export const SURFACE_RECIPES: Readonly<Record<SolidMaterial, SurfaceRecipe>> = {
  wall: PLASTER,
  slab: CONCRETE,
  floor: BOARDS,
  ceiling: CEILING,
  // Glass has no texture (gpu/realistic-materials.ts); the recipe is only a placeholder.
  glass: CEILING,
  frame: METAL,
  furniture: FABRIC,
  structure: CONCRETE,
  terrain: LAWN,
  vegetation: LAWN,
  // Water has its own material (gpu/water-material.ts).
  water: CEILING,
};

/** The ground around the model: the same lawn as the terrain's, so they meet unseen. */
export const GROUND_RECIPE: SurfaceRecipe = LAWN;

/** The realistic lawn's colour, for the ground around the model (sRGB hex). */
export const GROUND_COLOR = 0x6c8a44;
