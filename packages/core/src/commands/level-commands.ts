/** Commands that add, remove and edit levels. */
import type { LevelId } from "../ids.ts";
import { withEntry, withoutEntry, type Level } from "../model/model.ts";
import { levelSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import type { Millimeters } from "../units.ts";
import { levelChange } from "./changes.ts";
import type { Command } from "./command.ts";
import { levelHasViews } from "./view-commands.ts";

export const addLevel = (level: Level): Command => ({
  type: "level.add",
  apply: (model) => {
    const parsed = levelSchema.safeParse(level);
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    if (model.levels.has(level.id)) return err({ code: "level-exists", id: level.id });
    return ok({
      model: { ...model, levels: withEntry(model.levels, level.id, parsed.data) },
      changes: levelChange("added", level.id),
      inverse: removeLevel(level.id),
    });
  },
});

export const removeLevel = (id: LevelId): Command => ({
  type: "level.remove",
  apply: (model) => {
    const existing = model.levels.get(id);
    if (existing === undefined) return err({ code: "level-not-found", id });
    for (const element of model.elements.values()) {
      if (element.levelId === id) return err({ code: "level-in-use", id });
    }
    if (levelHasViews(model, id)) return err({ code: "level-in-use", id });
    for (const level of model.levels.values())
      if (level.repeats === id) return err({ code: "level-in-use", id });
    return ok({
      model: { ...model, levels: withoutEntry(model.levels, id) },
      changes: levelChange("removed", id),
      inverse: addLevel(existing),
    });
  },
});

export interface LevelPatch {
  readonly name?: string;
  readonly elevation?: Millimeters;
}

export const updateLevel = (id: LevelId, patch: LevelPatch): Command => ({
  type: "level.update",
  apply: (model) => {
    const existing = model.levels.get(id);
    if (existing === undefined) return err({ code: "level-not-found", id });
    const parsed = levelSchema.safeParse({ ...existing, ...patch });
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    return ok({
      model: { ...model, levels: withEntry(model.levels, id, parsed.data) },
      changes: levelChange("updated", id),
      inverse: updateLevel(id, { name: existing.name, elevation: existing.elevation }),
    });
  },
});
