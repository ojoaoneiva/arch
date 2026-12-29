/**
 * Blocks in the 3D view (M10.10, ADR-068): a pavimento tipo (one floor drawn on many levels) or
 * a group is picked whole by a click and entered by two. This is where the editing stands, a
 * state of the interface; the file knows nothing of it.
 */
import { drawnOn, type Solid } from "@grafita/views";
import {
  seriesSource,
  type ElementId,
  type GroupId,
  type LevelId,
  type Model,
} from "@grafita/core";
import type { Hit3d } from "@grafita/render3d";

export interface Blocks {
  /** The copy of a pavimento tipo picked by a click, not entered. */
  readonly picked?: LevelId | undefined;
  /** The copy entered, and the group entered inside or outside it. */
  readonly level?: LevelId | undefined;
  readonly group?: GroupId | undefined;
}

export const NO_BLOCKS: Blocks = {};

/** How many floors the level's elements are drawn on: 1 for a level of its own. */
export const copiesOf = (model: Model, levelId: LevelId): number =>
  drawnOn(model, seriesSource(model, levelId)).length;

/** The pavimento tipo a hit belongs to, when it has to be entered before editing in it. */
export const closedFloor = (
  model: Model,
  blocks: Blocks,
  hit: Pick<Hit3d, "level">,
): LevelId | undefined =>
  hit.level === undefined || hit.level === blocks.level || copiesOf(model, hit.level) < 2
    ? undefined
    : hit.level;

export const groupOf = (model: Model, id: ElementId): GroupId | undefined =>
  model.elements.get(id)?.groupId;

/** One step out: the group first, then the floor; the same object when nothing is entered. */
export const leaving = (blocks: Blocks): Blocks => {
  if (blocks.group !== undefined) return { level: blocks.level };
  return blocks.level === undefined && blocks.picked === undefined ? blocks : NO_BLOCKS;
};

/** The blocks that still exist after an undo or a deletion. */
export const existing = (model: Model, blocks: Blocks): Blocks => {
  const known = (id: LevelId | undefined): boolean => id === undefined || model.levels.has(id);
  const group =
    blocks.group === undefined ||
    [...model.elements.values()].some((e) => e.groupId === blocks.group);
  return known(blocks.level) && known(blocks.picked) && group ? blocks : NO_BLOCKS;
};

/** The solids with everything outside the entered block marked faint. */
export const fadedOutside = (
  solids: readonly Solid[],
  model: Model,
  { level, group }: Blocks,
): readonly Solid[] => {
  if (level === undefined && group === undefined) return solids;
  const inside = (s: Solid): boolean =>
    (level === undefined || s.level === level) &&
    (group === undefined || groupOf(model, s.source) === group);
  return solids.map((s) => (inside(s) ? s : { ...s, faded: true as const }));
};
