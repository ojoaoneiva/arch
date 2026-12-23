/**
 * Commands on types (doc 04 principle 1). Editing a type changes every element of that type at
 * once: that is the point of types. A type in use cannot be removed nor change its kind.
 */
import type { TypeId } from "../ids.ts";
import { withEntry, withoutEntry, type ElementType } from "../model/model.ts";
import { typeSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { emptyChanges } from "./changes.ts";
import type { Command } from "./command.ts";
import type { Model } from "../model/model.ts";
import type { DefinitionRegistry } from "../registry/registry.ts";

const isInUse = (model: Model, registry: DefinitionRegistry, id: TypeId): boolean => {
  for (const element of model.elements.values()) {
    if (registry.references(element.kind, element.props).types.includes(id)) return true;
  }
  return false;
};

/** Adds a type, or replaces the one with the same id. */
export const putType = (type: ElementType): Command => ({
  type: "type.put",
  apply: (model, context) => {
    const parsed = typeSchema.safeParse(type);
    if (!parsed.success) {
      return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
    }
    const props = context.registry.validateType(type.kind, type.props);
    if (!props.ok) return props;
    const before = model.types.get(type.id);
    if (
      before !== undefined &&
      before.kind !== type.kind &&
      isInUse(model, context.registry, type.id)
    ) {
      return err({ code: "type-kind-changed", id: type.id });
    }
    const stored: ElementType = { ...parsed.data, props: props.value };
    return ok({
      model: { ...model, types: withEntry(model.types, type.id, stored) },
      changes: emptyChanges(),
      inverse: before === undefined ? removeType(type.id) : putType(before),
    });
  },
});

export const removeType = (id: TypeId): Command => ({
  type: "type.remove",
  apply: (model, context) => {
    const existing = model.types.get(id);
    if (existing === undefined) return err({ code: "type-not-found", id });
    if (isInUse(model, context.registry, id)) return err({ code: "type-in-use", id });
    return ok({
      model: { ...model, types: withoutEntry(model.types, id) },
      changes: emptyChanges(),
      inverse: putType(existing),
    });
  },
});
