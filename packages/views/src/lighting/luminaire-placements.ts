/**
 * Where the lamps are at night (M7.5): every luminaire shown in 3D, at its mounting height on
 * each level that draws it (pavimento tipo repeats it), in model millimetres; and the content
 * library's lamps (M8), where their light comes from.
 */
import { DEVICE, vec3, type DeviceProps, type Element, type Model, type Vec3 } from "@grafita/core";
import { drawnOn, levelHeights, type SolidFilter } from "../solids/solids.ts";
import { libraryLamps } from "../library/library-placements.ts";

const lit = (element: Element, filter: SolidFilter): boolean =>
  element.kind === DEVICE &&
  (element.props as unknown as DeviceProps).system === "lighting" &&
  (filter.phases === undefined || filter.phases.has(element.phase ?? "new"));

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
