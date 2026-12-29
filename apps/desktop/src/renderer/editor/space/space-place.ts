/** Where a 3D gesture works: a level's plan to snap to, and how high each level stands. */
import { seriesSource, type LevelId, type Model } from "@grafita/core";
import { derivePlan, levelHeights } from "@grafita/views";
import { isLocked, type SessionSetup, type Working } from "../session-working.ts";
import type { SpacePlace } from "./space-types.ts";

/** The plan of a level, derived once while the model and the level stay the same. */
export const createPlaces = (setup: SessionSetup) => {
  let last: { readonly model: Model; readonly place: SpacePlace } | undefined;
  return (levelId: LevelId, working: Working): SpacePlace => {
    const model = setup.document.model();
    const elsewhere = seriesSource(model, levelId) !== seriesSource(model, working.levelId);
    if (last?.model !== model || last.place.levelId !== levelId) {
      const { phases } = working;
      const primitives = derivePlan(model, levelId, setup.plans, { phases });
      const pickable = primitives.filter((p) => !isLocked(model, p.source));
      last = { model, place: { levelId, primitives, pickable, elsewhere } };
    }
    return { ...last.place, elsewhere };
  };
};

export const levelHeight = (model: Model, levelId: LevelId, explode: number | undefined): number =>
  levelHeights(model, explode).get(levelId) ?? 0;
