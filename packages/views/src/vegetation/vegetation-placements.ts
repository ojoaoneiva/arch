/**
 * Where the realistic render grows its trees (M5C.17, ADR-059): every vegetation element shown
 * in 3D, with the base of its trunk in model millimetres (its level's height, the exploded gap
 * and its own ground offset), on each level that draws it, as deriveSolids places the solids.
 */
import {
  VEGETATION,
  vec3,
  type Element,
  type Model,
  type Vec3,
  type VegetationProps,
  type VegetationSpecies,
} from "@grafita/core";
import { drawnOn, levelHeights, type SolidFilter } from "../solids/solids.ts";

export interface VegetationPlacement {
  readonly base: Vec3;
  readonly rotation: number;
  readonly species: VegetationSpecies;
  readonly height: number;
  readonly canopy: number;
  readonly seed: number;
}

const shown = (element: Element, filter: SolidFilter): boolean =>
  element.kind === VEGETATION &&
  (filter.phases === undefined || filter.phases.has(element.phase ?? "new"));

export const vegetationPlacements = (
  model: Model,
  filter: SolidFilter = {},
): readonly VegetationPlacement[] => {
  const heights = levelHeights(model, filter.explode);
  const out: VegetationPlacement[] = [];
  for (const element of model.elements.values()) {
    if (!shown(element, filter)) continue;
    const props = element.props as unknown as VegetationProps;
    for (const id of drawnOn(model, element.levelId)) {
      if (filter.levels !== undefined && !filter.levels.has(id)) continue;
      const z = (heights.get(id) ?? 0) + props.baseOffset;
      out.push({
        base: vec3(props.position.x, props.position.y, z),
        rotation: props.rotation,
        species: props.species,
        height: props.height,
        canopy: props.canopy,
        seed: props.seed,
      });
    }
  }
  return out;
};
