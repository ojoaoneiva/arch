/**
 * Derived 3D solids (M2.7, rule 3): every building element describes itself as triangle meshes
 * in model millimetres (Z up, above project zero). The 3D renderer only draws them; nothing
 * here or there is stored. Registered per kind, like plan representations (rule 4).
 */
import type { Element, LevelId, Model, Phase } from "@grafita/core";
import type { Mesh } from "@grafita/geometry";

/** What a surface looks like in the 3D styles; colours belong to the renderer. */
export type SolidMaterial =
  "wall" | "slab" | "floor" | "ceiling" | "glass" | "frame" | "furniture" | "structure" | "terrain";

export interface Solid {
  readonly source: Element["id"];
  readonly mesh: Mesh;
  readonly material: SolidMaterial;
  /** A library finish's colour (sRGB, 0 to 1), over the material's in the shaded style. */
  readonly color?: readonly [number, number, number];
  /** A skin a click passes through to what it covers (a room's wall paint covers the wall). */
  readonly pickThrough?: true;
  /** A finish a few millimetres thick over another solid: it shows its colour, but its edges
   * are the covered solid's (its own thin sides would draw broken lines, M5C.4). */
  readonly skin?: true;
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
  return { solids: (element, model) => byKind.get(element.kind)?.solids(element, model) ?? [] };
};

export interface SolidFilter {
  /** Levels to show; all when absent. */
  readonly levels?: ReadonlySet<LevelId> | undefined;
  /** Phases to show; elements without a phase are new. All when absent. */
  readonly phases?: ReadonlySet<Phase> | undefined;
}

const lifted = (solid: Solid, dz: number): Solid => {
  if (dz === 0) return solid;
  const positions = solid.mesh.positions.map((value, i) => (i % 3 === 2 ? value + dz : value));
  return { ...solid, mesh: { ...solid.mesh, positions } };
};

/** Every solid of the model, at its level's elevation. */
export const deriveSolids = (
  model: Model,
  registry: SolidRegistry,
  filter: SolidFilter = {},
): readonly Solid[] => {
  const out: Solid[] = [];
  for (const element of model.elements.values()) {
    if (filter.levels !== undefined && !filter.levels.has(element.levelId)) continue;
    if (filter.phases !== undefined && !filter.phases.has(element.phase ?? "new")) continue;
    const elevation = model.levels.get(element.levelId)?.elevation ?? 0;
    out.push(...registry.solids(element, model).map((solid) => lifted(solid, elevation)));
  }
  return out;
};
