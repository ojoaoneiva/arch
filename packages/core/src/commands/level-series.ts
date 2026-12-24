/**
 * Pavimento tipo (M5C.8, ADR-055): a level that repeats another. The elements stay on the
 * source level only; plans, sections, elevations and the 3D draw them again on every level of
 * the series, at that level's elevation (rule 3: nothing is copied in the file). Editing on a
 * repeated level edits the source, so changing one floor changes all of them.
 *
 * A series is one step deep: a source repeats nothing, and a level that repeats has no
 * elements of its own. "Desligar da série" copies the source's elements onto the level, with
 * new ids, and ends the repetition; undo brings the series back.
 */
import { newElementId, type ElementId, type LevelId } from "../ids.ts";
import { withEntry, type Element, type Level, type Model } from "../model/model.ts";
import { err, ok } from "../result.ts";
import { IDENTITY } from "../transform2.ts";
import { levelChange } from "./changes.ts";
import type { Command } from "./command.ts";
import { pasteElements } from "./transform-commands.ts";
import { transaction } from "./transaction.ts";

/** The level whose elements a level shows: its source when it repeats one, else itself. */
export const seriesSource = (model: Model, levelId: LevelId): LevelId =>
  model.levels.get(levelId)?.repeats ?? levelId;

/** The levels that repeat `source`, lowest first. */
export const seriesOf = (model: Model, source: LevelId): readonly LevelId[] =>
  [...model.levels.values()]
    .filter((level) => level.repeats === source)
    .sort((a, b) => a.elevation - b.elevation)
    .map((level) => level.id);

const hasElements = (model: Model, levelId: LevelId): boolean =>
  [...model.elements.values()].some((e) => e.levelId === levelId);

/** Why `id` cannot repeat `source`, or undefined when it can. */
const seriesProblem = (model: Model, id: LevelId, source: LevelId): string | undefined => {
  const target = model.levels.get(source);
  if (target === undefined || source === id) return "the source must be another level";
  if (target.repeats !== undefined) return "the source must not repeat a level itself";
  if (seriesOf(model, id).length > 0) return "a source of a series cannot repeat a level";
  if (hasElements(model, id)) return "a level with elements cannot repeat another";
  return undefined;
};

/** Makes `id` repeat `source`, or (undefined) stand on its own again. */
export const setLevelRepeats = (id: LevelId, source: LevelId | undefined): Command => ({
  type: "level.repeats",
  apply: (model) => {
    const existing = model.levels.get(id);
    if (existing === undefined) return err({ code: "level-not-found", id });
    const problem = source === undefined ? undefined : seriesProblem(model, id, source);
    if (problem !== undefined) return err({ code: "invalid-input", issues: [problem] });
    const level: Level = {
      id: existing.id,
      name: existing.name,
      elevation: existing.elevation,
      ...(source === undefined ? {} : { repeats: source }),
    };
    return ok({
      model: { ...model, levels: withEntry(model.levels, id, level) },
      changes: levelChange("updated", id),
      inverse: setLevelRepeats(id, existing.repeats),
    });
  },
});

/**
 * "Desligar da série": the source's elements copied onto `id` (new ids, doors and windows on
 * the copies of their walls), and the level no longer repeats.
 */
export const detachLevel = (
  model: Model,
  id: LevelId,
  newId: () => ElementId = newElementId,
): Command | undefined => {
  const source = model.levels.get(id)?.repeats;
  if (source === undefined) return undefined;
  const elements: Element[] = [...model.elements.values()]
    .filter((e) => e.levelId === source)
    .map((e) => ({ ...e, levelId: id }));
  const pasted = pasteElements(elements, IDENTITY, newId);
  return transaction("level.detach", [setLevelRepeats(id, undefined), pasted.command]);
};
