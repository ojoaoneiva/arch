/**
 * The content library's catalog (M8, ADR-062): the materials and 3D models bundled with the
 * app, each with where it came from, its licence and its files. The content pipeline
 * (tooling/content) writes the catalog and the files; the app reads both and never downloads
 * anything (rule 10). The schema is checked at load too, so a pipeline mistake fails a test,
 * not a render.
 *
 * Units: model sizes and outlines in millimetres, plan axes (x east, y north); a material's
 * size is how many metres one copy of its textures covers. Names are i18n keys
 * (`content:<id>`), so the catalog holds no interface text (rule 6).
 */
import { z } from "zod";

export const MATERIAL_CATEGORIES = [
  "wood",
  "wood-floor",
  "concrete",
  "burnt-cement",
  "stone",
  "marble",
  "granite",
  "porcelain",
  "ceramic",
  "metal",
  "glass",
  "paint",
  "fabric",
  "other",
] as const;
export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number];

export const MODEL_CATEGORIES = [
  "tree",
  "palm",
  "shrub",
  "plant",
  "flower",
  "grass",
  "furniture",
  "lighting",
  "decor",
  "landscape",
  "urban",
] as const;
export type ModelCategory = (typeof MODEL_CATEGORIES)[number];

/** The library's tabs: one for materials, the rest group model categories. */
export const LIBRARY_SECTIONS = [
  "materials",
  "vegetation",
  "furniture",
  "lighting",
  "decor",
  "landscape",
  "urban",
] as const;
export type LibrarySection = (typeof LIBRARY_SECTIONS)[number];

export const SECTION_OF: Readonly<Record<ModelCategory, LibrarySection>> = {
  tree: "vegetation",
  palm: "vegetation",
  shrub: "vegetation",
  plant: "vegetation",
  flower: "vegetation",
  grass: "vegetation",
  furniture: "furniture",
  lighting: "lighting",
  decor: "decor",
  landscape: "landscape",
  urban: "urban",
};

const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/);
/** A file under the renderer's `content/` folder: lowercase names, no way up. */
const file = z.string().regex(/^content\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:webp|glb)$/);
const rgb = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1), z.number().min(0).max(1)]);
const unit = z.number().min(0).max(1);

export const sourceSchema = z.object({
  /**
   * Who published it: Poly Haven, ambientCG, made by the pipeline itself ("grafita"), or grown
   * at run time by ez-tree (the vegetation element's trees, ADR-059).
   */
  name: z.enum(["polyhaven", "ambientcg", "grafita", "ez-tree"]),
  /** The asset's page, for the credits; none for generated assets. */
  url: z.url().optional(),
  /** The asset's id at its source (ambientCG "WoodFloor051", Poly Haven "sofa_02"). */
  asset: z.string().max(64),
  authors: z.array(z.string().max(80)).max(8),
  /**
   * CC0 for every downloaded asset; "own" for what the pipeline generates (ADR-062); MIT for
   * ez-tree's generator (its bark and leaf textures are CC0).
   */
  license: z.enum(["CC0-1.0", "own", "MIT"]),
});
export type AssetSource = z.infer<typeof sourceSchema>;

const mapSchema = z.object({ file, bytes: z.number().int().positive(), pixels: z.number().int() });
export type MapFile = z.infer<typeof mapSchema>;

/** A floor's pattern in plan (the library's tile and herringbone drawings, M5B.21). */
export const planPatternSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("tile"), size: z.number().positive().max(5000) }),
  z.object({
    kind: z.literal("herringbone"),
    width: z.number().positive().max(1000),
    length: z.number().positive().max(5000),
  }),
]);

/** Glass and other see-through materials: physical values, no textures needed. */
const physicalSchema = z.object({
  transmission: unit,
  ior: z.number().min(1).max(2.5),
  thickness: z.number().min(0).max(0.1),
  tint: rgb,
});

export const materialSchema = z.object({
  kind: z.literal("material"),
  id,
  category: z.enum(MATERIAL_CATEGORIES),
  tags: z.array(z.string().max(40)).max(24),
  source: sourceSchema,
  thumb: file.optional(),
  /** Metres covered by one copy of the textures, across and along. */
  size: z.tuple([z.number().positive().max(50), z.number().positive().max(50)]),
  /**
   * The maps: colour (sRGB), normal (OpenGL convention), and ORM (red ambient occlusion,
   * green roughness, blue metalness, the glTF packing); height where the source has one.
   */
  maps: z.object({
    color: mapSchema.optional(),
    normal: mapSchema.optional(),
    orm: mapSchema.optional(),
    height: mapSchema.optional(),
  }),
  /** Which of the ORM's channels hold real data (a missing one is plain white or black). */
  has: z.object({ ao: z.boolean(), metalness: z.boolean(), height: z.boolean() }),
  /** The textures' average colour (sRGB), roughness and metalness: flat styles and plan. */
  color: rgb,
  roughness: unit,
  metalness: unit,
  physical: physicalSchema.optional(),
  /** A colour over the colour map (paints sharing one plaster texture), sRGB. */
  tint: rgb.optional(),
  pattern: planPatternSchema.optional(),
  bytes: z.number().int().min(0),
});
export type CatalogMaterial = z.infer<typeof materialSchema>;

const point = z.tuple([z.number(), z.number()]);

export const variantSchema = z.object({
  /** The variant's node in the model file; its levels of detail are `<node>-lod0..2`. */
  node: z.string().regex(/^v[0-9]{1,2}$/),
  /** Width (x), depth (y) and height, in millimetres, at scale 1. */
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  /** Footprint seen from above (convex hull, mm, counter-clockwise, centred on the base). */
  outline: z.array(point).min(3).max(64),
  /** Triangles of each level of detail, from the closest. */
  triangles: z.tuple([z.number().int(), z.number().int(), z.number().int()]),
});
export type ModelVariant = z.infer<typeof variantSchema>;

export const modelSchema = z.object({
  kind: z.literal("model"),
  id,
  category: z.enum(MODEL_CATEGORIES),
  tags: z.array(z.string().max(40)).max(24),
  source: sourceSchema,
  thumb: file.optional(),
  file,
  bytes: z.number().int().positive(),
  variants: z.array(variantSchema).min(1).max(16),
  /** How far the top sways in a strong wind (metres per metre of height); plants only. */
  wind: z.number().min(0).max(0.5).optional(),
  /** Seeded variation of plants: scale range and hue shift (ADR-062). */
  vary: z
    .object({ scale: z.tuple([z.number().positive(), z.number().positive()]), hue: unit })
    .optional(),
  /** A lamp: where its light comes from, mm above its base (night lights, M7.5). */
  emitter: z.object({ height: z.number().min(0).max(20_000) }).optional(),
  /** Where it stands: on the floor, on a wall, hanging from the ceiling, on a table. */
  mount: z.enum(["floor", "wall", "ceiling", "table"]),
});
export type CatalogModel = z.infer<typeof modelSchema>;

/** A tree grown at run time by the vegetation element's generator (ez-tree, ADR-059). */
export const speciesSchema = z.object({
  kind: z.literal("species"),
  id,
  category: z.enum(MODEL_CATEGORIES),
  tags: z.array(z.string().max(40)).max(24),
  source: sourceSchema,
  /** The vegetation element's species. */
  species: z.string().max(32),
});
export type CatalogSpecies = z.infer<typeof speciesSchema>;

export const entrySchema = z.discriminatedUnion("kind", [
  materialSchema,
  modelSchema,
  speciesSchema,
]);
export type CatalogEntry = z.infer<typeof entrySchema>;

export const catalogSchema = z.object({
  version: z.number().int().positive(),
  entries: z.array(entrySchema).max(2000),
});
export type Catalog = z.infer<typeof catalogSchema>;
