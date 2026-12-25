/**
 * The trees of the realistic render (M5C.17, ADR-059), as plain numbers: which ez-tree preset
 * grows each species, and how a grown tree is placed and scaled to the element's size.
 *
 * Growing a tree takes a moment, so a render grows only a few shapes per species (variants)
 * and repeats them; each copy turns by its own seed (the golden angle, about 137.5°, so
 * neighbours never look the same way) and stretches to its own height and canopy.
 */
import type { Vec3, VegetationSpecies } from "@grafita/core";
import { METRES_PER_MM, toScene } from "./realistic-geometry.ts";

/** A tree or bush to draw: the element's properties, its base in the model (mm, Z up). */
export interface TreeRequest {
  readonly base: Vec3;
  readonly rotation: number;
  readonly species: VegetationSpecies;
  readonly height: number;
  readonly canopy: number;
  readonly seed: number;
}

/** The ez-tree presets (MIT, bundled) that grow each species. */
export const TREE_PRESETS: Readonly<Record<VegetationSpecies, readonly string[]>> = {
  oak: ["Oak Medium", "Oak Large"],
  ash: ["Ash Medium", "Ash Large"],
  aspen: ["Aspen Medium", "Aspen Large"],
  pine: ["Pine Medium", "Pine Large"],
  bush: ["Bush 1", "Bush 2", "Bush 3"],
  "ipe-yellow": ["Ash Medium", "Ash Large"],
  "ipe-purple": ["Ash Medium", "Ash Large"],
};

/** Crowns in bloom (M8): the ipês' leaves become clusters of flowers of this colour (sRGB). */
export const BLOSSOM: Partial<Record<VegetationSpecies, readonly [number, number, number]>> = {
  "ipe-yellow": [0.98, 0.8, 0.16],
  "ipe-purple": [0.8, 0.42, 0.78],
};

/** Shapes grown per species and preset at most. */
export const VARIANTS = 2;

export interface TreeVariant {
  readonly preset: string;
  /** The seed ez-tree grows the shape from. */
  readonly seed: number;
  /** One key per grown shape, shared by every copy of it. */
  readonly key: string;
  /** Leaves other than the preset's: the aspen's (and some bushes') are autumn yellow; the
   * render keeps summer green. */
  readonly leaves?: string;
  /** Flowers in place of the leaves, of this colour (the ipês). */
  readonly blossom?: readonly [number, number, number];
}

const SUMMER_LEAVES: Partial<Record<VegetationSpecies, string>> = { aspen: "ash", bush: "ash" };

export const variantOf = (tree: TreeRequest): TreeVariant => {
  const presets = TREE_PRESETS[tree.species];
  const preset = presets[tree.seed % presets.length] as string;
  const shape = Math.floor(tree.seed / presets.length) % VARIANTS;
  const key = `${preset}#${shape.toString()}`;
  const leaves = SUMMER_LEAVES[tree.species];
  const blossom = BLOSSOM[tree.species];
  return {
    preset,
    seed: 1 + shape * 7919,
    key: blossom === undefined ? key : `${key}@${tree.species}`,
    ...(leaves === undefined ? {} : { leaves }),
    ...(blossom === undefined ? {} : { blossom }),
  };
};

/** The size of a grown shape, in metres: its height and its widest span in plan. */
export interface GrownSize {
  readonly height: number;
  readonly width: number;
}

export interface TreeTransform {
  readonly position: readonly [number, number, number];
  /** About the vertical (Y in the scene). */
  readonly turn: number;
  readonly scale: readonly [number, number, number];
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/**
 * Where a copy stands and how it stretches: to the element's height, and across to its canopy,
 * but never more than 40 % wider or 30 % narrower than the shape's own proportion (a tree
 * squeezed further looks wrong).
 */
export const treeTransform = (tree: TreeRequest, grown: GrownSize): TreeTransform => {
  const up = (tree.height * METRES_PER_MM) / Math.max(grown.height, 1e-3);
  const wide = (tree.canopy * METRES_PER_MM) / Math.max(grown.width, 1e-3);
  const across = Math.min(Math.max(wide, up * 0.7), up * 1.4);
  return {
    position: toScene(tree.base),
    turn: tree.rotation + tree.seed * GOLDEN_ANGLE,
    scale: [across, up, across],
  };
};
