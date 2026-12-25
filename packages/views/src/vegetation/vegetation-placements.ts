/**
 * Where the realistic render grows its trees (M5C.17, ADR-059): every vegetation element shown
 * in 3D, with the base of its trunk in model millimetres (its level's height, the exploded gap
 * and its own ground offset), on each level that draws it, as deriveSolids places the solids.
 */
import {
  DEVICE,
  VEGETATION,
  vec3,
  type DeviceProps,
  type Element,
  type Model,
  type Vec3,
  type VegetationProps,
  type VegetationSpecies,
} from "@grafita/core";
import { drawnOn, levelHeights, type SolidFilter } from "../solids/solids.ts";
import { libraryLamps } from "../library/library-placements.ts";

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

const lit = (element: Element, filter: SolidFilter): boolean =>
  element.kind === DEVICE &&
  (element.props as unknown as DeviceProps).system === "lighting" &&
  (filter.phases === undefined || filter.phases.has(element.phase ?? "new"));

/**
 * Where the lamps are at night (M7.5): every luminaire shown in 3D, at its mounting height on
 * each level that draws it (pavimento tipo repeats it), in model millimetres; and the content
 * library's lamps (M8), where their light comes from.
 */
export const luminairePlacements = (model: Model, filter: SolidFilter = {}): readonly Vec3[] => {
  const heights = levelHeights(model, filter.explode);
  const out: Vec3[] = [];
  for (const element of model.elements.values()) {
    if (!lit(element, filter)) continue;
    const props = element.props as unknown as DeviceProps;
    for (const id of drawnOn(model, element.levelId)) {
      if (filter.levels !== undefined && !filter.levels.has(id)) continue;
      const z = (heights.get(id) ?? 0) + props.height;
      out.push(vec3(props.position.x, props.position.y, z));
    }
  }
  return [...out, ...libraryLamps(model, filter)];
};
