/**
 * Derives the plan of one level from the model (rule 3: views are derived, never stored).
 * Elements on hidden layers are left out. Block contents are drawn through the same registry,
 * at most MAX_BLOCK_DEPTH levels deep, so a block that contains itself cannot loop forever.
 */
import type { BlockPart, Element, ElementId, LevelId, Model } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRegistry, PlanScope } from "./plan-registry.ts";

export const MAX_BLOCK_DEPTH = 8;

/** The scope a representation draws in (exported for previews of nested drawings). */
export const scopeAt = (model: Model, registry: PlanRegistry, depth: number): PlanScope => ({
  model,
  drawPart: (part: BlockPart, source: ElementId) => {
    if (depth >= MAX_BLOCK_DEPTH) return [];
    const element = { id: source, kind: part.kind, levelId: "" as LevelId, props: part.props };
    return registry.draw(element, scopeAt(model, registry, depth + 1));
  },
});

/** Whether the element's layer is shown (no layer = the default layer, always shown). */
export const isOnVisibleLayer = (model: Model, element: Element): boolean =>
  element.layerId === undefined || model.layers.get(element.layerId)?.visible !== false;

export const derivePlan = (
  model: Model,
  levelId: LevelId,
  registry: PlanRegistry,
): readonly DrawingPrimitive[] => {
  const scope = scopeAt(model, registry, 0);
  return [...model.elements.values()]
    .filter((element) => element.levelId === levelId && isOnVisibleLayer(model, element))
    .flatMap((element) => registry.draw(element, scope));
};
