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
import { openedSolids } from "./open-storey.ts";
import type { Solid } from "./solid.ts";
import { finishMaterial, surfaceOf } from "../bim/finish-materials.ts";

export type { Solid, SolidMaterial, SolidWater } from "./solid.ts";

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
    s.material === "glass" || s.material === "water" || s.finish !== undefined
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
  /** Elements the view hides (M11.4), with what they host. */
  readonly hidden?: ReadonlySet<ElementId> | undefined;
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

/** Whether a view shows the element, wherever its level is. */
export const wanted = (element: Element, { only, phases, hidden }: SolidFilter): boolean =>
  (only === undefined || only.has(element.id)) &&
  hidden?.has(element.id) !== true &&
  (phases === undefined || phases.has(element.phase ?? "new"));

/** Paint goes with the wall it covers; the room that owns it stays. */
const uncovered = (solids: readonly Solid[], { hidden }: SolidFilter): readonly Solid[] =>
  hidden === undefined || hidden.size === 0
    ? solids
    : solids.filter((s) => s.covers === undefined || !hidden.has(s.covers));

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
    const whole = uncovered(registry.solids(element, model), filter);
    const solids = filter.open === true ? openedSolids(whole, element, model) : whole;
    for (const id of levels) {
      const height = heights.get(id) ?? 0;
      out.push(...solids.map((solid) => lifted(solid, id, height)));
    }
  }
  return out;
};
