/**
 * Levels in the navigator (M2.1): the levels from the lowest up, and a new level placed one
 * storey above the highest (a 2.80 m wall plus a 12 cm slab, the usual Brazilian house storey).
 */
import { addLevel, mm, newLevelId, type Command, type Level, type Model } from "@grafita/core";

export const STOREY_HEIGHT = 2920;

export const sortedLevels = (model: Model): readonly Level[] =>
  [...model.levels.values()].sort((a, b) => a.elevation - b.elevation);

export const newLevelCommand = (
  model: Model,
  nameFor: (n: number) => string,
): { command: Command; level: Level } => {
  const levels = sortedLevels(model);
  const top = levels.at(-1)?.elevation ?? 0;
  const elevation = levels.length === 0 ? 0 : top + STOREY_HEIGHT;
  const level: Level = { id: newLevelId(), name: nameFor(levels.length), elevation: mm(elevation) };
  return { command: addLevel(level), level };
};

/** The level's elevation in metres for the navigator ("+2,92"). */
export const elevationMetres = (level: Level): number => level.elevation / 1000;
