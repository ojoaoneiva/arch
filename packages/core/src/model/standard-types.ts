/**
 * The types every project starts with (doc 04 principle 1): three wall types an architect in
 * Brazil uses daily. Their ids are fixed, so projects made before M2 receive the same types on
 * migration and a wall type keeps its identity across projects. Names are i18n keys; a renamed
 * type keeps the name the user typed.
 */
import type { TypeId } from "../ids.ts";
import type { ElementType } from "./model.ts";

export const WALL_TYPE_MASONRY_15 = "00000000-0000-4000-8000-000000000151" as TypeId;
export const WALL_TYPE_MASONRY_25 = "00000000-0000-4000-8000-000000000251" as TypeId;
export const WALL_TYPE_DRYWALL_10 = "00000000-0000-4000-8000-000000000101" as TypeId;

/** Wall materials; each has a hatch and a colour in the derived views. */
export const WALL_MATERIALS = [
  "masonry",
  "concrete",
  "plaster",
  "drywall",
  "insulation",
  "wood",
  "stone",
  "glass",
  "generic",
] as const;
export type WallMaterial = (typeof WALL_MATERIALS)[number];

/** What a layer does (board "Parede com camadas"): the core carries the wall and is kept. */
export const LAYER_ROLES = ["core", "finish", "insulation"] as const;
export type LayerRole = (typeof LAYER_ROLES)[number];

/**
 * How a layer's cut is filled in plan. None set on any layer: the whole cut is one solid poché,
 * as the drawing standard draws it; set: each layer draws its own fill.
 */
export const LAYER_FILLS = ["solid", "hatch", "dots", "none"] as const;
export type LayerFill = (typeof LAYER_FILLS)[number];

export interface WallLayer {
  readonly material: WallMaterial;
  /** Millimetres, from the wall's left face (looking from start to end) to its right face. */
  readonly thickness: number;
  readonly role?: LayerRole | undefined;
  /** The user's name for it ("Reboco externo"); the material's name when absent. */
  readonly name?: string | undefined;
  readonly fill?: LayerFill | undefined;
}

/** The core: the layer marked so, or else the thickest one. */
export const coreLayer = (layers: readonly WallLayer[]): number => {
  const marked = layers.findIndex((layer) => layer.role === "core");
  if (marked >= 0) return marked;
  let best = 0;
  layers.forEach((layer, i) => {
    if (layer.thickness > (layers[best]?.thickness ?? 0)) best = i;
  });
  return best;
};

const wallType = (id: TypeId, name: string, layers: readonly WallLayer[]): ElementType => ({
  id,
  kind: "wall",
  name,
  props: { layers },
});

export const STANDARD_TYPES: readonly ElementType[] = [
  wallType(WALL_TYPE_MASONRY_15, "types.wall.masonry15", [
    { material: "plaster", thickness: 15 },
    { material: "masonry", thickness: 120 },
    { material: "plaster", thickness: 15 },
  ]),
  wallType(WALL_TYPE_MASONRY_25, "types.wall.masonry25", [
    { material: "plaster", thickness: 20 },
    { material: "masonry", thickness: 210 },
    { material: "plaster", thickness: 20 },
  ]),
  wallType(WALL_TYPE_DRYWALL_10, "types.wall.drywall10", [
    { material: "drywall", thickness: 12.5 },
    { material: "insulation", thickness: 75 },
    { material: "drywall", thickness: 12.5 },
  ]),
];
