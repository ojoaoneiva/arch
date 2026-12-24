/**
 * The material library of the realistic view (M7.7): each library finish's surface, made from
 * what the finish says of itself (its pattern and size, its sheen, its relief), so a new finish
 * in the catalog gets a fitting material without a table here.
 *
 * - Tiles: square pieces of the finish's size with sunken grout joints (3 mm), a near-even
 *   glaze; one texture covers as many whole tiles as fit in about 1.2 m, so the joints repeat
 *   exactly.
 * - Herringbone: drawn as short strips laid with shifted joints (the strips' width and length
 *   are the finish's); the zig-zag itself is not drawn (a limit of the joint mask).
 * - Sheen sets the roughness: matte paint scatters, satin wood and cement shine softly, glazed
 *   tile reflects the sky and the room (glossy, but not a mirror).
 * - Relief adds a felt texture (textured paint).
 */
import type { SurfaceFinish } from "@grafita/views";
import type { SurfaceRecipe } from "./surface-pixels.ts";

const ROUGHNESS: Readonly<Record<SurfaceFinish["sheen"], readonly [number, number]>> = {
  matte: [0.95, 0.82],
  satin: [0.55, 0.35],
  gloss: [0.24, 0.1],
};

/** Metres a texture aims to cover. */
const SPAN = 1.2;
/** Grout and strip joints, metres. */
const JOINT = 0.003;

const patterned = (recipe: SurfaceRecipe, pattern: SurfaceFinish["pattern"]): SurfaceRecipe => {
  if (pattern.kind === "tile") {
    const piece = pattern.size / 1000;
    const count = Math.max(1, Math.round(SPAN / piece));
    return {
      ...recipe,
      tones: [226, 255],
      grain: 48,
      stretch: 1,
      joints: { across: count, along: count, width: JOINT / piece },
      size: count * piece,
    };
  }
  if (pattern.kind === "herringbone") {
    const [width, length] = [pattern.width / 1000, pattern.length / 1000];
    // Whole strips along a row: the texture spans a number of strip lengths.
    const along = Math.max(1, Math.round(SPAN / length));
    const size = along * length;
    const across = Math.max(1, Math.round(size / width));
    return { ...recipe, joints: { across, along, width: JOINT / width }, size };
  }
  return recipe;
};

const RECIPES = new Map<string, SurfaceRecipe>();

/**
 * The recipe of a finish over `base` (the solid's own material). The same finish always gives
 * the same recipe object, so its pixels are made once (they are cached by recipe).
 */
export const finishRecipe = (finish: SurfaceFinish, base: SurfaceRecipe): SurfaceRecipe => {
  const key = `${JSON.stringify(finish)}|${JSON.stringify(base)}`;
  const found = RECIPES.get(key);
  if (found !== undefined) return found;
  const relief = finish.relief === "coarse" ? { bump: 0.7, grain: 40 } : {};
  const made = {
    ...patterned(base, finish.pattern),
    roughness: ROUGHNESS[finish.sheen],
    ...relief,
  };
  RECIPES.set(key, made);
  return made;
};
