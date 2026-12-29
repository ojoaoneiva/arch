/**
 * The finish materials of the library (M5B.21): floors and wall finishes a room can take. Each
 * names its pattern in plan and its colour in 3D; the names are i18n keys
 * (`materials.<id>`), so the catalog stays free of text. Sizes are VERIFICAR against the
 * products the author uses.
 *
 * Since M8 a room may also take any material of the content library (its PBR maps): the finish
 * then carries the material's id as `texture`, its average colour for the flat styles and its
 * tile pattern, when it has one, for the plan. A material the designer imported into the
 * project (ADR-063) is named `asset:<uuid of its colour image>` and found in the project.
 */
import { importedAsset, type Project } from "@grafita/core";
import { materialEntry, type CatalogMaterial, type MaterialCategory } from "@grafita/content";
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
  /** A content library material (M8): the realistic views draw its maps. */
  readonly texture?: string;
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

/** Categories laid on floors; the others go on walls unless the designer says otherwise. */
const FLOORS: ReadonlySet<MaterialCategory> = new Set([
  "wood-floor",
  "concrete",
  "burnt-cement",
  "stone",
  "marble",
  "granite",
  "porcelain",
]);

const sheenOf = (roughness: number): Sheen => {
  if (roughness < 0.3) return "gloss";
  return roughness < 0.6 ? "satin" : "matte";
};

/** A content library material as a finish (M8). */
export const libraryFinish = (m: CatalogMaterial): FinishMaterial => ({
  id: m.id,
  group: FLOORS.has(m.category) ? "floor" : "wall",
  pattern: m.pattern ?? NONE,
  color: m.color,
  sheen: sheenOf(m.roughness),
  relief: "smooth",
  texture: m.id,
});

/** A material imported into the project (M8), drawn plain in plan. */
const projectFinish = (id: string, project: Project | undefined): FinishMaterial | undefined => {
  const asset = importedAsset(id);
  const m = project?.materials?.find((p) => p.color === asset);
  if (m === undefined) return undefined;
  const [r, g, b] = m.average;
  return {
    id,
    group: "floor",
    pattern: NONE,
    color: [r, g, b],
    sheen: sheenOf(m.roughness),
    relief: "smooth",
    texture: id,
  };
};

/** What the realistic material needs of a finish, without its name and group. */
export const surfaceOf = ({ pattern, sheen, relief, texture }: SurfaceFinish): SurfaceFinish => ({
  pattern,
  sheen,
  relief,
  ...(texture === undefined ? {} : { texture }),
});

export const finishMaterial = (
  id: string | undefined,
  project?: Project,
): FinishMaterial | undefined => {
  if (id === undefined) return undefined;
  const own = FINISH_MATERIALS.find((m) => m.id === id);
  if (own !== undefined) return own;
  const entry = materialEntry(id);
  return entry === undefined ? projectFinish(id, project) : libraryFinish(entry);
};
