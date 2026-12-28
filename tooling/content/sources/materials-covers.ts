/**
 * Ground covers (M9): lawns and moss for the terrain, baked from Poly Haven's CC0 grass
 * scans (cover-bake.ts). One square of each repeats over the whole terrain.
 */
import type { MaterialSource } from "./source-types.ts";

export const COVER_MATERIALS: readonly MaterialSource[] = [
  {
    id: "lawn-bermuda",
    category: "ground-cover",
    names: { pt: "Grama-bermuda", en: "Bermuda grass", es: "Césped bermuda" },
    cover: { asset: "grass_bermuda_01", size: 0.8, tufts: true, skip: ["seedling", "single"] },
    tags: ["lawn", "grass", "tufts"],
  },
  {
    id: "lawn-meadow",
    category: "ground-cover",
    names: { pt: "Grama alta", en: "Tall grass", es: "Hierba alta" },
    cover: { asset: "grass_medium_01", size: 1.6, tufts: true },
    tags: ["lawn", "grass", "meadow", "tufts"],
  },
  {
    id: "moss",
    category: "ground-cover",
    names: { pt: "Musgo", en: "Moss", es: "Musgo" },
    cover: { asset: "moss_01", size: 0.4, tufts: false },
    tags: ["moss", "shade"],
  },
];
