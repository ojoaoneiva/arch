/** Every curated material, in the library's order. */
import { COVER_MATERIALS } from "./materials-covers.ts";
import { TILE_METAL_MATERIALS } from "./materials-tiles-metal.ts";
import { WALL_OTHER_MATERIALS } from "./materials-walls-other.ts";
import { WOOD_STONE_MATERIALS } from "./materials-wood-stone.ts";
import type { MaterialSource } from "./source-types.ts";

export const MATERIALS: readonly MaterialSource[] = [
  ...WOOD_STONE_MATERIALS,
  ...TILE_METAL_MATERIALS,
  ...WALL_OTHER_MATERIALS,
  ...COVER_MATERIALS,
];
