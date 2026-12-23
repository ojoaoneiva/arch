/**
 * The region of a room (M2.5): the hole of the level's wall union around the room's seed.
 * The union is computed once per model and level; see geometry/polygon/regions.ts.
 */
import type { Element, LevelId, Model, RoomProps } from "@grafita/core";
import { area, pointInRing, unionRings, type Ring } from "@grafita/geometry";
import { levelWalls } from "./wall-model.ts";

const holesCache = new WeakMap<Model, Map<LevelId, readonly Ring[]>>();

const levelHoles = (model: Model, levelId: LevelId): readonly Ring[] => {
  let byLevel = holesCache.get(model);
  if (byLevel === undefined) {
    byLevel = new Map();
    holesCache.set(model, byLevel);
  }
  const known = byLevel.get(levelId);
  if (known !== undefined) return known;
  const outlines = [...levelWalls(model, levelId).values()].map((w) => w.shape.outline);
  const holes = unionRings(outlines)
    .flatMap((polygon) => polygon.slice(1))
    .sort((a, b) => area(a) - area(b));
  byLevel.set(levelId, holes);
  return holes;
};

/** The closed region around the room's seed, or undefined when the walls do not close it. */
export const roomRegion = (model: Model, room: Element): Ring | undefined => {
  const seed = (room.props as unknown as RoomProps).seed;
  return levelHoles(model, room.levelId).find((hole) => pointInRing(seed, hole));
};

/** Every closed region of a level, smallest first (for a tool that places rooms by click). */
export const closedRegions = (model: Model, levelId: LevelId): readonly Ring[] =>
  levelHoles(model, levelId);
