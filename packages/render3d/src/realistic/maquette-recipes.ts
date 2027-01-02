/**
 * What a maquette is made of (M10.16, ADR-070, docs/14 section 13): card, balsa, foam and
 * acrylic, as procedural surfaces (surface-pixels.ts). Sizes are those of a 1:100 maquette seen
 * in the model's metres: a pearl of foam of 2 mm covers 200 mm. Paint and library finishes do
 * not reach a maquette.
 */
import type { Solid } from "@grafita/views";
import type { SurfaceRecipe } from "./surface-pixels.ts";

export interface MaquetteSurface {
  readonly name: "card" | "ribbed" | "balsa" | "foam";
  readonly recipe: SurfaceRecipe;
  /** Before the light (sRGB hex). */
  readonly color: number;
}

/** Warm white card: matte, with a faint grain. */
const CARD_RECIPE: SurfaceRecipe = {
  tones: [243, 255],
  roughness: [1, 0.92],
  bump: 0.03,
  grain: 40,
  stretch: 1,
  size: 3,
};
const CARD: MaquetteSurface = { name: "card", recipe: CARD_RECIPE, color: 0xf4f0e8 };
/** Fluted card for the bands between windows. */
const RIBBED: MaquetteSurface = {
  name: "ribbed",
  recipe: { ...CARD_RECIPE, tones: [205, 255], bump: 0.5, ribs: 24 },
  color: 0xf4f0e8,
};
const BALSA: MaquetteSurface = {
  name: "balsa",
  recipe: {
    tones: [178, 255],
    roughness: [0.95, 0.8],
    bump: 0.12,
    grain: 48,
    stretch: 12,
    size: 3,
  },
  color: 0xe0c7a4,
};
const FOAM: MaquetteSurface = {
  name: "foam",
  recipe: {
    tones: [236, 255],
    roughness: [0.95, 0.7],
    bump: 0.12,
    grain: 32,
    stretch: 1,
    pearls: 15,
    size: 3,
  },
  color: 0xe8e9ea,
};

/** Longer than it is tall: a beam, not a column. */
const lying = ({ mesh: { positions: p } }: Solid): boolean => {
  const size = [0, 1, 2].map((axis) => {
    let [low, high] = [Infinity, -Infinity];
    for (let i = axis; i < p.length; i += 3) {
      low = Math.min(low, p[i] ?? 0);
      high = Math.max(high, p[i] ?? 0);
    }
    return high - low;
  });
  return Math.hypot(size[0] ?? 0, size[1] ?? 0) > (size[2] ?? 0);
};

const CUT_FROM: Readonly<Record<Solid["material"], MaquetteSurface | undefined>> = {
  wall: CARD,
  slab: CARD,
  floor: CARD,
  ceiling: CARD,
  structure: CARD,
  glass: undefined,
  frame: BALSA,
  furniture: BALSA,
  terrain: FOAM,
  vegetation: FOAM,
  water: FOAM,
};

/** The material each solid is cut from; undefined for glass, which is acrylic. */
export const maquetteSurface = (solid: Solid): MaquetteSurface | undefined => {
  if (solid.material === "structure") return lying(solid) ? RIBBED : CARD;
  return CUT_FROM[solid.material];
};
