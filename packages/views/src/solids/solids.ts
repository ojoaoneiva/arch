/**
 * Derived 3D solids (M2.7, rule 3): every building element describes itself as triangle meshes
 * in model millimetres (Z up, above project zero). The 3D renderer only draws them; nothing
 * here or there is stored. Registered per kind, like plan representations (rule 4).
 */
import {
  seriesOf,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type Phase,
} from "@grafita/core";
import type { Mesh } from "@grafita/geometry";
import { openedSolids } from "./open-storey.ts";
import { finishMaterial, surfaceOf, type SurfaceFinish } from "../bim/finish-materials.ts";

/** What a surface looks like in the 3D styles; colours belong to the renderer. */
export type SolidMaterial =
  | "wall"
  | "slab"
  | "floor"
  | "ceiling"
  | "glass"
  | "frame"
  | "furniture"
  | "structure"
  | "terrain"
  | "vegetation";

export interface Solid {
  readonly source: Element["id"];
  readonly mesh: Mesh;
  readonly material: SolidMaterial;
  /** A library finish's colour (sRGB, 0 to 1), over the material's in the shaded style. */
  readonly color?: readonly [number, number, number];
  /** A library finish's pattern, sheen and relief, for the realistic material (M7.7). */
  readonly finish?: SurfaceFinish;
  /** A skin a click passes through to what it covers (a room's wall paint covers the wall). */
  readonly pickThrough?: true;
  /** A finish a few millimetres thick over another solid: it shows its colour, but its edges
   * are the covered solid's (its own thin sides would draw broken lines, M5C.4). */
  readonly skin?: true;
  /**
   * A stand-in volume (M8): a library model's footprint raised to its height. The working views
   * draw it and clicks, sections and the walk collide with it; the realistic views hide it and
   * draw the model itself.
   */
  readonly proxy?: true;
  /** The level this copy stands on: a pavimento tipo draws one element on many (M10.10). */
  readonly level?: LevelId;
  /** Outside the block being edited: drawn faint, and not hit by clicks (M10.10). */
  readonly faded?: true;
}

export interface SolidRepresentation {
  readonly kind: string;
  /** Meshes relative to the element's level (z = 0 at the level). */
  readonly solids: (element: Element, model: Model) => readonly Solid[];
}

export interface SolidRegistry {
  readonly solids: (element: Element, model: Model) => readonly Solid[];
}

export const createSolidRegistry = (
  representations: readonly SolidRepresentation[],
): SolidRegistry => {
  const byKind = new Map(representations.map((r) => [r.kind, r]));
  return {
    solids: (element, model) => {
      const solids = byKind.get(element.kind)?.solids(element, model) ?? [];
      return painted(solids, element, model);
    },
  };
};

/** The element's own `finish` over what has no finish yet; glass stays glass (M10.12). */
const painted = (solids: readonly Solid[], element: Element, model: Model): readonly Solid[] => {
  const id = element.props["finish"];
  const finish = typeof id === "string" ? finishMaterial(id, model.project) : undefined;
  if (finish === undefined) return solids;
  return solids.map((s) =>
    s.material === "glass" || s.finish !== undefined
      ? s
      : { ...s, color: finish.color, finish: surfaceOf(finish) },
  );
};

export interface SolidFilter {
  /** Levels to show; all when absent. */
  readonly levels?: ReadonlySet<LevelId> | undefined;
  /** Phases to show; elements without a phase are new. All when absent. */
  readonly phases?: ReadonlySet<Phase> | undefined;
  /** Pavimentos explodidos (M5C.10): the n-th level from the bottom rises n times this. */
  readonly explode?: number | undefined;
  /** Each level without its lid (M10.20): no ceilings nor upper slabs, stairs up to its top. */
  readonly open?: boolean | undefined;
  /** Only these elements (a preview of what a command would change, M10.8). */
  readonly only?: ReadonlySet<ElementId> | undefined;
}

const lifted = (solid: Solid, level: LevelId, dz: number): Solid => {
  if (dz === 0) return { ...solid, level };
  const positions = solid.mesh.positions.map((value, i) => (i % 3 === 2 ? value + dz : value));
  return { ...solid, level, mesh: { ...solid.mesh, positions } };
};

/**
 * The levels an element on `levelId` is drawn on: its own and, for the source of a pavimento
 * tipo series (M5C.8, ADR-055), every level that repeats it.
 */
export const drawnOn = (model: Model, levelId: LevelId): readonly LevelId[] => [
  levelId,
  ...seriesOf(model, levelId),
];

/**
 * Every solid of the model, at its level's elevation; the elements of a series' source again
 * on each level that repeats it, still with the source element's id (a click there picks it).
 */
/** How high each level's solids stand: its elevation, plus the exploded gap for its rank. */
export const levelHeights = (model: Model, explode = 0): ReadonlyMap<LevelId, number> => {
  const levels = [...model.levels.values()].sort((a, b) => a.elevation - b.elevation);
  return new Map(levels.map((level, rank) => [level.id, level.elevation + rank * explode]));
};

const wanted = (element: Element, { only, phases }: SolidFilter): boolean =>
  (only === undefined || only.has(element.id)) &&
  (phases === undefined || phases.has(element.phase ?? "new"));

export const deriveSolids = (
  model: Model,
  registry: SolidRegistry,
  filter: SolidFilter = {},
): readonly Solid[] => {
  const out: Solid[] = [];
  const heights = levelHeights(model, filter.explode);
  for (const element of model.elements.values()) {
    if (!wanted(element, filter)) continue;
    const levels = drawnOn(model, element.levelId).filter(
      (id) => filter.levels === undefined || filter.levels.has(id),
    );
    if (levels.length === 0) continue;
    const whole = registry.solids(element, model);
    const solids = filter.open === true ? openedSolids(whole, element, model) : whole;
    for (const id of levels) {
      const height = heights.get(id) ?? 0;
      out.push(...solids.map((solid) => lifted(solid, id, height)));
    }
  }
  return out;
};
