/**
 * The region of a room (M2.5): the hole of the level's wall union around the room's seed.
 * The union is computed once per model and level; see geometry/polygon/regions.ts.
 */
import {
  ROOM_SEPARATOR,
  type Element,
  type LevelId,
  type Model,
  type RoomProps,
  type RoomSeparatorProps,
} from "@grafita/core";
import { area, pointInRing, unionRings, type Ring } from "@grafita/geometry";
import { levelWalls } from "./wall-model.ts";

/**
 * A separator as a sliver the union can use (M5B.9): 2 mm wide, its ends pushed 50 mm on so they
 * reach into the walls even when a click fell a little short of a face, and the space splits.
 */
const SLIVER_HALF = 1;
const SLIVER_REACH = 50;

export const separatorSliver = ({ start, end }: RoomSeparatorProps): Ring | undefined => {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length < 1) return undefined;
  const ux = (end.x - start.x) / length;
  const uy = (end.y - start.y) / length;
  const a = { x: start.x - ux * SLIVER_REACH, y: start.y - uy * SLIVER_REACH };
  const b = { x: end.x + ux * SLIVER_REACH, y: end.y + uy * SLIVER_REACH };
  const nx = -uy * SLIVER_HALF;
  const ny = ux * SLIVER_HALF;
  return [
    { x: a.x + nx, y: a.y + ny },
    { x: b.x + nx, y: b.y + ny },
    { x: b.x - nx, y: b.y - ny },
    { x: a.x - nx, y: a.y - ny },
  ];
};

const levelSlivers = (model: Model, levelId: LevelId): Ring[] =>
  [...model.elements.values()]
    .filter((e) => e.kind === ROOM_SEPARATOR && e.levelId === levelId)
    .map((e) => separatorSliver(e.props as unknown as RoomSeparatorProps))
    .filter((ring): ring is Ring => ring !== undefined);

const holesCache = new WeakMap<Model, Map<LevelId, readonly Ring[]>>();

const levelHoles = (model: Model, levelId: LevelId): readonly Ring[] => {
  let byLevel = holesCache.get(model);
  if (byLevel === undefined) {
    byLevel = new Map();
    holesCache.set(model, byLevel);
  }
  const known = byLevel.get(levelId);
  if (known !== undefined) return known;
  const outlines = [
    ...[...levelWalls(model, levelId).values()].map((w) => w.shape.outline),
    ...levelSlivers(model, levelId),
  ];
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
