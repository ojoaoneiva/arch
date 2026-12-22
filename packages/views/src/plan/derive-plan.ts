/** Derives the plan of one level from the model (rule 3: views are derived, never stored). */
import type { LevelId, Model } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRegistry } from "./plan-registry.ts";

export const derivePlan = (
  model: Model,
  levelId: LevelId,
  registry: PlanRegistry,
): readonly DrawingPrimitive[] =>
  [...model.elements.values()]
    .filter((element) => element.levelId === levelId)
    .flatMap((element) => registry.draw(element));
