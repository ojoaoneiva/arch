/**
 * The finish materials of the library (M5B.21): floors and wall finishes a room can take. Each
 * names its pattern in plan and its colour in 3D; the names are i18n keys
 * (`materials.<id>`), so the catalog stays free of text. Sizes are VERIFICAR against the
 * products the author uses.
 */
export type FloorPattern =
  | { readonly kind: "none" }
  | { readonly kind: "tile"; readonly size: number }
  | { readonly kind: "herringbone"; readonly width: number; readonly length: number };

export type MaterialGroup = "floor" | "wall";

/** How a surface reflects (M7.7): matte paint, satin wood or cement, glazed tile. */
export type Sheen = "matte" | "satin" | "gloss";
/** Whether a surface has a felt texture (textured paint) or reads smooth. */
export type Relief = "smooth" | "coarse";

/** What the realistic view needs of a finish to make its material (M7.7). */
export interface SurfaceFinish {
  readonly pattern: FloorPattern;
  readonly sheen: Sheen;
  readonly relief: Relief;
}

export interface FinishMaterial extends SurfaceFinish {
  readonly id: string;
  readonly group: MaterialGroup;
  /** sRGB, 0 to 1. */
  readonly color: readonly [number, number, number];
}

const NONE: FloorPattern = { kind: "none" };

export const FINISH_MATERIALS: readonly FinishMaterial[] = [
  {
    id: "wood-herringbone",
    group: "floor",
    pattern: { kind: "herringbone", width: 90, length: 450 },
    color: [0.78, 0.62, 0.45],
    sheen: "satin",
    relief: "smooth",
  },
  {
    id: "tile-23",
    group: "floor",
    pattern: { kind: "tile", size: 230 },
    color: [0.86, 0.86, 0.84],
    sheen: "gloss",
    relief: "smooth",
  },
  {
    id: "tile-48",
    group: "floor",
    pattern: { kind: "tile", size: 480 },
    color: [0.9, 0.89, 0.86],
    sheen: "gloss",
    relief: "smooth",
  },
  {
    id: "porcelain-90",
    group: "floor",
    pattern: { kind: "tile", size: 900 },
    color: [0.85, 0.83, 0.8],
    sheen: "gloss",
    relief: "smooth",
  },
  {
    id: "burnt-cement",
    group: "floor",
    pattern: NONE,
    color: [0.66, 0.66, 0.64],
    sheen: "satin",
    relief: "smooth",
  },
  {
    id: "white-paint",
    group: "wall",
    pattern: NONE,
    color: [0.96, 0.96, 0.95],
    sheen: "matte",
    relief: "smooth",
  },
  {
    id: "texture-paint",
    group: "wall",
    pattern: NONE,
    color: [0.92, 0.9, 0.86],
    sheen: "matte",
    relief: "coarse",
  },
  {
    id: "ceramic-30x60",
    group: "wall",
    pattern: { kind: "tile", size: 300 },
    color: [0.93, 0.93, 0.92],
    sheen: "gloss",
    relief: "smooth",
  },
];

export const finishMaterial = (id: string | undefined): FinishMaterial | undefined =>
  FINISH_MATERIALS.find((m) => m.id === id);
