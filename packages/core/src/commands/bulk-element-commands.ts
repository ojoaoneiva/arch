/**
 * Many elements in one step (import, paste, array). The model is immutable, so a single-element
 * command copies the element map: fine for one edit, quadratic for 50 000. These commands copy
 * the map once per batch, which keeps bulk operations linear (M0-B10 benchmark).
 */
import type { ElementId } from "../ids.ts";
import type { Element } from "../model/model.ts";
import { err, ok } from "../result.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";
import { forgetConcealed } from "./conceal-commands.ts";
import { prepareElement } from "./element-commands.ts";
import { findDependant } from "./relations.ts";
import { restoreElements } from "./restore-elements.ts";
import { transaction } from "./transaction.ts";
import { withoutWallPaint } from "../bim/paint.ts";

export const addElements = (elements: readonly Element[]): Command => ({
  type: "element.add-many",
  apply: (model, context) => {
    const next = new Map(model.elements);
    for (const element of elements) {
      // Checking against `next` also catches duplicate ids inside the batch.
      const prepared = prepareElement({ ...model, elements: next }, context, element);
      if (!prepared.ok) return prepared;
      next.set(element.id, prepared.value);
    }
    const ids = elements.map((element) => element.id);
    return ok({
      model: { ...model, elements: next },
      changes: { ...emptyChanges(), elements: { added: ids, updated: [], removed: [] } },
      inverse: removeElements(ids),
    });
  },
});

/** Puts back what was removed and, when rooms lost paint with it, the rooms as they were. */
const undoRemoval = (
  removed: readonly Element[],
  rooms: readonly Element[],
  views: readonly Command[],
): Command => {
  const paint = rooms.length === 0 ? [] : [restoreElements(rooms)];
  const more = [...paint, ...views];
  return more.length === 0
    ? addElements(removed)
    : transaction("element.unremove-many", [addElements(removed), ...more]);
};

/**
 * Removes elements; in the same step a room forgets the paint of a removed wall (ADR-069) and
 * the views forget that they hid it (ADR-080).
 */
export const removeElements = (ids: readonly ElementId[]): Command => ({
  type: "element.remove-many",
  apply: (model, context) => {
    const next = new Map(model.elements);
    for (const id of ids) {
      if (!next.delete(id)) return err({ code: "element-not-found", id });
    }
    // Model order puts every host before what it hosts, so the inverse can add them back.
    const removed = [...model.elements.values()].filter((element) => !next.has(element.id));
    const gone = new Set(ids);
    const dependant = findDependant(next.values(), context.registry, gone);
    if (dependant !== undefined) return err({ code: "element-in-use", id: dependant.id });
    const rooms = withoutWallPaint([...next.values()], gone);
    for (const room of rooms) next.set(room.id, room);
    const updated = rooms.map((room) => room.id);
    const before = updated.map((id) => model.elements.get(id) as Element);
    const forgotten = forgetConcealed(model, gone);
    return ok({
      model: { ...forgotten.model, elements: next },
      changes: { ...emptyChanges(), elements: { added: [], updated, removed: [...ids] } },
      inverse: undoRemoval(removed, before, forgotten.undo),
    });
  },
});
