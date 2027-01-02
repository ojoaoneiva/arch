/** Hiding elements in one view (M11.4, ADR-080), and forgetting the ones that are deleted. */
import type { ElementId } from "../ids.ts";
import type { Model } from "../model/model.ts";
import { err, ok } from "../result.ts";
import { concealedIn, type ConcealPlace } from "../views/concealed.ts";
import { VIEW_MAX_CONCEALED } from "../views/view-schemas.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";

const listOf = (ids: readonly ElementId[]): readonly ElementId[] | undefined =>
  ids.length === 0 ? undefined : ids;

/** The record without the keys that hold nothing, as files are written. */
const compact = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

const written = (model: Model, place: ConcealPlace, ids: readonly ElementId[]): Model => {
  if (place.kind === "view") {
    const view = model.views.get(place.id);
    if (view === undefined) return model;
    const next = compact({ ...view, concealed: listOf(ids) });
    return { ...model, views: new Map(model.views).set(view.id, next) };
  }
  const lists = compact({ ...model.project.concealed, [place.kind]: listOf(ids) });
  const concealed = Object.keys(lists).length === 0 ? undefined : lists;
  return { ...model, project: compact({ ...model.project, concealed }) };
};

/** Sets which elements a view hides, whatever it hid before. */
export const setConcealed = (place: ConcealPlace, ids: readonly ElementId[]): Command => ({
  type: "view.set-concealed",
  apply: (model) => {
    if (place.kind === "view" && !model.views.has(place.id))
      return err({ code: "view-not-found", id: place.id });
    const missing = ids.find((id) => !model.elements.has(id));
    if (missing !== undefined) return err({ code: "element-not-found", id: missing });
    const unique = [...new Set(ids)];
    if (unique.length > VIEW_MAX_CONCEALED)
      return err({ code: "invalid-input", issues: ["too many hidden elements"] });
    return ok({
      model: written(model, place, unique),
      changes: emptyChanges(),
      inverse: setConcealed(place, concealedIn(model, place)),
    });
  },
});

const placesOf = (model: Model): readonly ConcealPlace[] => [
  { kind: "plan" },
  { kind: "scene" },
  ...[...model.views.keys()].map((id): ConcealPlace => ({ kind: "view", id })),
];

/** The model whose views no longer name the elements `gone`, and what puts the names back. */
export const forgetConcealed = (
  model: Model,
  gone: ReadonlySet<ElementId>,
): { readonly model: Model; readonly undo: readonly Command[] } => {
  let next = model;
  const undo: Command[] = [];
  for (const place of placesOf(model)) {
    const before = concealedIn(model, place);
    const after = before.filter((id) => !gone.has(id));
    if (after.length === before.length) continue;
    next = written(next, place, after);
    undo.push(setConcealed(place, before));
  }
  return { model: next, undo };
};
