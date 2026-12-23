/**
 * Relations between elements are checked by the core (doc 04 principle 5): a door needs an
 * existing wall to host it, a wall needs an existing wall type, and nothing may be removed while
 * another element still depends on it. The UI removes dependants together with the host.
 */
import type { ElementId } from "../ids.ts";
import type { Element, Model } from "../model/model.ts";
import type { DefinitionRegistry } from "../registry/registry.ts";
import { err, ok, type Result } from "../result.ts";
import type { CommandError } from "./command.ts";

/** Checks that everything `props` references exists and has an allowed kind. */
export const checkReferences = (
  model: Model,
  registry: DefinitionRegistry,
  kind: string,
  props: Readonly<Record<string, unknown>>,
): Result<true, CommandError> => {
  const references = registry.references(kind, props);
  for (const reference of references.elements) {
    const target = model.elements.get(reference.id);
    if (target === undefined || !reference.kinds.includes(target.kind)) {
      return err({ code: "invalid-reference", id: reference.id });
    }
  }
  for (const typeId of references.types) {
    if (model.types.get(typeId)?.kind !== kind) return err({ code: "type-not-found", id: typeId });
  }
  return ok(true);
};

/** The first remaining element that references one of `removed`, if any. */
export const findDependant = (
  elements: Iterable<Element>,
  registry: DefinitionRegistry,
  removed: ReadonlySet<ElementId>,
): Element | undefined => {
  for (const element of elements) {
    const references = registry.references(element.kind, element.props);
    if (references.elements.some((reference) => removed.has(reference.id))) return element;
  }
  return undefined;
};

/** Every element that depends, directly or not, on one of `ids` (for a cascading delete). */
export const dependantsOf = (
  model: Model,
  registry: DefinitionRegistry,
  ids: readonly ElementId[],
): readonly ElementId[] => {
  const found = new Set<ElementId>(ids);
  let grew = true;
  while (grew) {
    grew = false;
    for (const element of model.elements.values()) {
      if (found.has(element.id)) continue;
      const references = registry.references(element.kind, element.props).elements;
      if (references.some((reference) => found.has(reference.id))) {
        found.add(element.id);
        grew = true;
      }
    }
  }
  return [...found].filter((id) => !ids.includes(id));
};
