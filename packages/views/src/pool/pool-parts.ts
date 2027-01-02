/**
 * The outlines of a pool (M11.12), all from the inner one the model keeps: the shell and the
 * coping grow outwards from it. What the pool digs out of the ground and of the slabs around it
 * is its widest outline, from below its bottom to just over its rim.
 */
import {
  POOL,
  POOL_SHELL,
  type Element,
  type LevelId,
  type Model,
  type PoolProps,
  type Vec2,
} from "@grafita/core";
import type { Ring } from "@grafita/geometry";
import { setbackRing } from "../terrain/setback.ts";

/** The coping's stone. */
export const COPING_THICKNESS = 40;
/** A floor's finish this high over the rim still opens around the basin. */
const OVER_RIM = 100;

export const poolOf = (element: Element): PoolProps => element.props as unknown as PoolProps;

/** The inner outline grown outwards. */
export const grown = (boundary: readonly Vec2[], distance: number): Ring =>
  distance <= 0 ? boundary : setbackRing(boundary, -distance);

export const shellRing = (pool: PoolProps): Ring => grown(pool.boundary, POOL_SHELL);
/** The coping's outer edge; the shell's when there is none. */
export const outerRing = (pool: PoolProps): Ring =>
  grown(pool.boundary, Math.max(POOL_SHELL, pool.coping));

/** The water's surface above the pool's level, or nothing for an empty basin. */
export const surfaceHeight = (pool: PoolProps): number | undefined =>
  pool.waterLevel < pool.depth ? pool.offset - pool.waterLevel : undefined;

interface Dug {
  readonly ring: Ring;
  /** Above project zero. */
  readonly bottom: number;
  readonly top: number;
}

const dug = new WeakMap<Model, readonly Dug[]>();

const digs = (model: Model): readonly Dug[] => {
  const known = dug.get(model);
  if (known !== undefined) return known;
  const made = [...model.elements.values()]
    .filter((e) => e.kind === POOL)
    .map((e): Dug => {
      const pool = poolOf(e);
      const rim = (model.levels.get(e.levelId)?.elevation ?? 0) + pool.offset;
      return { ring: outerRing(pool), bottom: rim - pool.depth - POOL_SHELL, top: rim + OVER_RIM };
    });
  dug.set(model, made);
  return made;
};

/** The outlines the pools open in what lies between two heights of a level. */
export const poolHoles = (
  model: Model,
  level: LevelId,
  [z0, z1]: readonly [number, number],
): readonly Ring[] => {
  const base = model.levels.get(level)?.elevation ?? 0;
  return digs(model)
    .filter(({ bottom, top }) => base + z0 < top && base + z1 > bottom)
    .map(({ ring }) => ring);
};
