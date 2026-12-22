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
import { prepareElement } from "./element-commands.ts";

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

export const removeElements = (ids: readonly ElementId[]): Command => ({
  type: "element.remove-many",
  apply: (model) => {
    const next = new Map(model.elements);
    const removed: Element[] = [];
    for (const id of ids) {
      const existing = next.get(id);
      if (existing === undefined) return err({ code: "element-not-found", id });
      removed.push(existing);
      next.delete(id);
    }
    return ok({
      model: { ...model, elements: next },
      changes: { ...emptyChanges(), elements: { added: [], updated: [], removed: [...ids] } },
      inverse: addElements(removed),
    });
  },
});
