/**
 * One level seen without what covers it (M10.20, ADR-071): ceilings, ceiling skins and slabs in
 * the upper half of the storey go; walls keep their whole height; stairs and elevators, which
 * run through the building, stop at the storey's top.
 */
import {
  CEILING,
  DEFAULT_WALL_HEIGHT,
  ELEVATOR,
  RAMP,
  SLAB,
  STAIR,
  type Element,
  type LevelId,
  type Model,
  type SurfaceProps,
} from "@grafita/core";
import type { Solid } from "./solids.ts";

const THROUGH: ReadonlySet<string> = new Set([STAIR, RAMP, ELEVATOR]);

/** Height of the level: up to the next one above it, or a usual wall on the last. */
export const storeyHeight = (model: Model, levelId: LevelId): number => {
  const base = model.levels.get(levelId)?.elevation ?? 0;
  const above = [...model.levels.values()].map((l) => l.elevation - base).filter((h) => h > 0);
  return above.length === 0 ? DEFAULT_WALL_HEIGHT : Math.min(...above);
};

const isLid = (element: Element, top: number): boolean =>
  element.kind === CEILING ||
  (element.kind === SLAB && (element.props as unknown as SurfaceProps).offset > top / 2);

/**
 * The mesh up to `top`: triangles wholly above go, the others have their upper corners brought
 * down to it. The pieces are upright prisms (treads, shaft walls), so this cuts them flat.
 */
const cutAbove = (solid: Solid, top: number): Solid => {
  const { positions, indices } = solid.mesh;
  const height = (corner: number): number => positions[(indices[corner] ?? 0) * 3 + 2] ?? 0;
  const kept = indices.filter((_, i) => {
    const first = i - (i % 3);
    return Math.min(height(first), height(first + 1), height(first + 2)) < top;
  });
  const lowered = positions.map((v, i) => (i % 3 === 2 ? Math.min(v, top) : v));
  return { ...solid, mesh: { positions: lowered, indices: kept } };
};

export const openedSolids = (
  solids: readonly Solid[],
  element: Element,
  model: Model,
): readonly Solid[] => {
  const top = storeyHeight(model, element.levelId);
  if (isLid(element, top)) return [];
  if (THROUGH.has(element.kind)) return solids.map((s) => cutAbove(s, top));
  return solids.filter((s) => s.material !== "ceiling");
};
