/**
 * Where the realistic views draw the library's models (M8, ADR-062): every library object shown
 * in 3D, with its base in model millimetres (its level's height, the exploded gap and its own
 * elevation), on each level that draws it, as deriveSolids places the stand-in volumes.
 */
import {
  LIBRARY_OBJECT,
  vec3,
  type Element,
  type ElementId,
  type LibraryObjectProps,
  type Model,
  type Vec3,
} from "@grafita/core";
import { modelEntry } from "@grafita/content";
import { drawnOn, levelHeights, wanted, type SolidFilter } from "../solids/solids.ts";

export interface LibraryPlacement {
  readonly source: ElementId;
  /** A catalog id or `asset:<uuid>`. */
  readonly model: string;
  readonly variant: number;
  readonly base: Vec3;
  readonly rotation: number;
  readonly mirrored: boolean;
  readonly scale: number;
  readonly seed: number;
}

const shown = (element: Element, filter: SolidFilter): boolean =>
  element.kind === LIBRARY_OBJECT && wanted(element, filter);

/** Each shown library object once per level that draws it, with `base` the height there. */
const each = (
  model: Model,
  filter: SolidFilter,
  visit: (props: LibraryObjectProps, element: Element, z: number) => void,
): void => {
  const heights = levelHeights(model, filter.explode);
  for (const element of model.elements.values()) {
    if (!shown(element, filter)) continue;
    const props = element.props as unknown as LibraryObjectProps;
    for (const id of drawnOn(model, element.levelId))
      if (filter.levels === undefined || filter.levels.has(id))
        visit(props, element, (heights.get(id) ?? 0) + props.elevation);
  }
};

export const libraryPlacements = (
  model: Model,
  filter: SolidFilter = {},
): readonly LibraryPlacement[] => {
  const out: LibraryPlacement[] = [];
  each(model, filter, (p, element, z) => {
    out.push({
      source: element.id,
      model: p.model,
      variant: p.variant,
      base: vec3(p.position.x, p.position.y, z),
      rotation: p.rotation,
      mirrored: p.mirrored,
      scale: p.scale,
      seed: p.seed,
    });
  });
  return out;
};

export interface LibraryLamp {
  readonly source: ElementId;
  readonly at: Vec3;
}

/** The library's lamps (M8): where each one's light comes from, lit at night like luminaires. */
export const libraryLamps = (model: Model, filter: SolidFilter = {}): readonly LibraryLamp[] => {
  const out: LibraryLamp[] = [];
  each(model, filter, (p, { id }, z) => {
    const emitter = modelEntry(p.model)?.emitter;
    if (emitter !== undefined)
      out.push({
        source: id,
        at: vec3(p.position.x, p.position.y, z + emitter.height * p.scale),
      });
  });
  return out;
};
