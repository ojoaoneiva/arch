/**
 * Layers, groups and element metadata (M1.4). Each is a Command with its inverse, so layer
 * changes and grouping go through undo like any drawing edit (rule 2).
 */
import { newGroupId, type ElementId, type GroupId, type LayerId } from "../ids.ts";
import { withEntry, withoutEntry, type Element, type Layer, type Model } from "../model/model.ts";
import { layerSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { emptyChanges, type ChangeSet } from "./changes.ts";
import type { Command, CommandError } from "./command.ts";
import { transaction } from "./transaction.ts";

const updatedElements = (ids: readonly ElementId[]): ChangeSet => ({
  ...emptyChanges(),
  elements: { added: [], updated: [...ids], removed: [] },
});

/** Adds a layer, or replaces one with the same id (rename, visibility, lock). */
export const putLayer = (layer: Layer): Command => ({
  type: "layer.put",
  apply: (model) => {
    const parsed = layerSchema.safeParse(layer);
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    const before = model.layers.get(layer.id);
    return ok({
      model: { ...model, layers: withEntry(model.layers, layer.id, parsed.data) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeLayer(layer.id) : putLayer(before),
    });
  },
});

/** Removes an empty layer (elements must move to another layer first). */
export const removeLayer = (id: LayerId): Command => ({
  type: "layer.remove",
  apply: (model) => {
    const existing = model.layers.get(id);
    if (existing === undefined) return err({ code: "layer-not-found", id });
    for (const element of model.elements.values()) {
      if (element.layerId === id) return err({ code: "layer-in-use", id });
    }
    return ok({
      model: { ...model, layers: withoutEntry(model.layers, id) },
      changes: emptyChanges(),
      inverse: putLayer(existing),
    });
  },
});

type Patch = (element: Element) => Element;

/** Applies `patch` to each element; the inverse restores the exact previous elements. */
const patchElements = (
  type: string,
  ids: readonly ElementId[],
  patch: Patch,
  guard?: (model: Model) => CommandError | undefined,
): Command => ({
  type,
  apply: (model) => {
    const refused = guard?.(model);
    if (refused !== undefined) return err(refused);
    const next = new Map(model.elements);
    const before: Element[] = [];
    for (const id of ids) {
      const existing = next.get(id);
      if (existing === undefined) return err({ code: "element-not-found", id });
      before.push(existing);
      next.set(id, patch(existing));
    }
    return ok({
      model: { ...model, elements: next },
      changes: updatedElements(ids),
      inverse: restore(before),
    });
  },
});

const restore = (elements: readonly Element[]): Command =>
  patchElements(
    "element.restore-meta",
    elements.map((e) => e.id),
    (current) => elements.find((e) => e.id === current.id) ?? current,
  );

const without = (element: Element, key: "layerId" | "groupId"): Element =>
  Object.fromEntries(Object.entries(element).filter(([k]) => k !== key)) as unknown as Element;

/** Moves elements to a layer (undefined = the default layer). */
export const setElementsLayer = (
  ids: readonly ElementId[],
  layerId: LayerId | undefined,
): Command =>
  patchElements(
    "element.set-layer",
    ids,
    (e) => (layerId === undefined ? without(e, "layerId") : { ...e, layerId }),
    (model) =>
      layerId === undefined || model.layers.has(layerId)
        ? undefined
        : { code: "layer-not-found", id: layerId },
  );

/** Groups elements: they get one new group id (replacing any previous group). */
export const groupElements = (
  ids: readonly ElementId[],
  groupId: GroupId = newGroupId(),
): Command => patchElements("element.group", ids, (e) => ({ ...e, groupId }));

export const ungroupElements = (ids: readonly ElementId[]): Command =>
  patchElements("element.ungroup", ids, (e) => without(e, "groupId"));

/** Every element in the same group as one of `ids` (a click on one selects the group). */
export const withGroupMates = (model: Model, ids: Iterable<ElementId>): ReadonlySet<ElementId> => {
  const result = new Set(ids);
  const groups = new Set([...result].flatMap((id) => model.elements.get(id)?.groupId ?? []));
  if (groups.size === 0) return result;
  for (const element of model.elements.values()) {
    if (element.groupId !== undefined && groups.has(element.groupId)) result.add(element.id);
  }
  return result;
};

/**
 * Runs `command` and puts the elements it added, that have no layer yet, on `layerId` (the
 * current layer). One step: undo removes the elements and their layer together.
 */
export const onLayer = (command: Command, layerId: LayerId): Command => ({
  type: command.type,
  apply: (model, context) => {
    const first = command.apply(model, context);
    if (!first.ok) return first;
    const added = first.value.changes.elements.added.filter(
      (id) => first.value.model.elements.get(id)?.layerId === undefined,
    );
    if (added.length === 0) return first;
    const second = setElementsLayer(added, layerId).apply(first.value.model, context);
    if (!second.ok) return second;
    return ok({
      model: second.value.model,
      changes: first.value.changes,
      inverse: transaction(`${command.type}:undo`, [second.value.inverse, first.value.inverse]),
    });
  },
});
