/** Puts whole elements back as they were: the inverse of an edit that touches many at once. */
import type { Element } from "../model/model.ts";
import { err, ok } from "../result.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";

export const restoreElements = (elements: readonly Element[]): Command => ({
  type: "element.restore-many",
  apply: (model) => {
    const next = new Map(model.elements);
    const current: Element[] = [];
    for (const element of elements) {
      const existing = next.get(element.id);
      if (existing === undefined) return err({ code: "element-not-found", id: element.id });
      current.push(existing);
      next.set(element.id, element);
    }
    const ids = elements.map((element) => element.id);
    return ok({
      model: { ...model, elements: next },
      changes: { ...emptyChanges(), elements: { added: [], updated: ids, removed: [] } },
      inverse: restoreElements(current),
    });
  },
});
