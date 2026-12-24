/**
 * Derives the plan of one level from the model (rule 3: views are derived, never stored).
 * Elements on hidden layers are left out. Block contents are drawn through the same registry,
 * at most MAX_BLOCK_DEPTH levels deep, so a block that contains itself cannot loop forever.
 */
import {
  ROOM_SEPARATOR,
  seriesSource,
  type BlockPart,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type Phase,
} from "@grafita/core";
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

export interface PlanFilter {
  /** Renovation phases to show (M2.9); elements without a phase are new. All when absent. */
  readonly phases?: ReadonlySet<Phase> | undefined;
  /** Elements a saved view shows (M3.2: categories); all when absent. */
  readonly include?: ((element: Element) => boolean) | undefined;
  /** Room separators are drawn only when asked (M5B.9): the editor's toggle, never sheets. */
  readonly separators?: boolean | undefined;
}

/** What a renovation removes is drawn in the demolition style, without its fills. */
const asDemolished = (primitives: readonly DrawingPrimitive[]): DrawingPrimitive[] =>
  primitives.flatMap((p) =>
    p.kind === "fill" ? [] : [{ ...p, style: p.style === "axis" ? p.style : "demolished" }],
  );

export const derivePlan = (
  model: Model,
  levelId: LevelId,
  registry: PlanRegistry,
  filter: PlanFilter = {},
): readonly DrawingPrimitive[] => {
  const scope = scopeAt(model, registry, 0);
  const { phases, include, separators = false } = filter;
  // A repeated level (pavimento tipo, M5C.8) draws its source level's elements.
  const source = seriesSource(model, levelId);
  return [...model.elements.values()]
    .filter((element) => element.levelId === source && isOnVisibleLayer(model, element))
    .filter((element) => phases === undefined || phases.has(element.phase ?? "new"))
    .filter((element) => include === undefined || include(element))
    .filter((element) => separators || element.kind !== ROOM_SEPARATOR)
    .flatMap((element) => {
      const drawn = registry.draw(element, scope);
      return element.phase === "demolished" ? asDemolished(drawn) : drawn;
    });
};
