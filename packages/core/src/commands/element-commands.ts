/** Commands that add, remove and edit elements. Props are validated by the registered definition. */
import type { ElementId } from "../ids.ts";
import { withEntry, withoutEntry, type Element, type Model } from "../model/model.ts";
import { elementSchema } from "../model/schemas.ts";
import { err, ok } from "../result.ts";
import { elementChange } from "./changes.ts";
import type { Command, CommandContext, CommandError } from "./command.ts";
import { forgetConcealed } from "./conceal-commands.ts";
import { transaction } from "./transaction.ts";
import type { Result } from "../result.ts";
import { translation, type Affine2 } from "../transform2.ts";
import type { Vec2 } from "../vector.ts";
import { checkReferences, findDependant } from "./relations.ts";

const validateProps = (
  context: CommandContext,
  kind: string,
  props: unknown,
): Result<Readonly<Record<string, unknown>>, CommandError> => {
  const validated = context.registry.validate(kind, props);
  return validated.ok ? validated : err(validated.error);
};

/** Checks a new element against the model and its definition; returns what will be stored. */
export const prepareElement = (
  model: Model,
  context: CommandContext,
  element: Element,
): Result<Element, CommandError> => {
  const parsed = elementSchema.safeParse(element);
  if (!parsed.success) {
    return err({ code: "invalid-input", issues: parsed.error.issues.map((i) => i.message) });
  }
  if (model.elements.has(element.id)) return err({ code: "element-exists", id: element.id });
  if (!model.levels.has(element.levelId)) {
    return err({ code: "level-not-found", id: element.levelId });
  }
  const props = validateProps(context, element.kind, element.props);
  if (!props.ok) return props;
  const references = checkReferences(model, context.registry, element.kind, props.value);
  return references.ok ? ok({ ...parsed.data, props: props.value }) : references;
};

export const addElement = (element: Element): Command => ({
  type: "element.add",
  apply: (model, context) => {
    const prepared = prepareElement(model, context, element);
    if (!prepared.ok) return prepared;
    const stored = prepared.value;
    return ok({
      model: { ...model, elements: withEntry(model.elements, element.id, stored) },
      changes: elementChange("added", element.id),
      inverse: removeElement(element.id),
    });
  },
});

export const removeElement = (id: ElementId): Command => ({
  type: "element.remove",
  apply: (model, context) => {
    const existing = model.elements.get(id);
    if (existing === undefined) return err({ code: "element-not-found", id });
    const dependant = findDependant(model.elements.values(), context.registry, new Set([id]));
    if (dependant !== undefined) return err({ code: "element-in-use", id });
    const forgotten = forgetConcealed(model, new Set([id]));
    const { undo } = forgotten;
    return ok({
      model: { ...forgotten.model, elements: withoutEntry(model.elements, id) },
      changes: elementChange("removed", id),
      inverse:
        undo.length === 0
          ? addElement(existing)
          : transaction("element.unremove", [addElement(existing), ...undo]),
    });
  },
});

/** Replaces all props of an element (partial edits are built by the caller). */
export const setElementProps = (
  id: ElementId,
  props: Readonly<Record<string, unknown>>,
): Command => ({
  type: "element.set-props",
  apply: (model, context) => {
    const existing = model.elements.get(id);
    if (existing === undefined) return err({ code: "element-not-found", id });
    const validated = validateProps(context, existing.kind, props);
    if (!validated.ok) return validated;
    const references = checkReferences(model, context.registry, existing.kind, validated.value);
    if (!references.ok) return references;
    return ok({
      model: {
        ...model,
        elements: withEntry(model.elements, id, { ...existing, props: validated.value }),
      },
      changes: elementChange("updated", id),
      inverse: setElementProps(id, existing.props),
    });
  },
});

/** Maps an element through `m` using its registered `transform` (CLAUDE.md rule 4). */
export const transformElement = (id: ElementId, m: Affine2): Command => ({
  type: "element.transform",
  apply: (model, context) => {
    const existing = model.elements.get(id);
    if (existing === undefined) return err({ code: "element-not-found", id });
    const mapped = context.registry.transform(existing.kind, existing.props, m);
    if (!mapped.ok) return mapped;
    return setElementProps(id, mapped.value).apply(model, context);
  },
});

/** Moves an element by `delta` (mm, plan). */
export const moveElement = (id: ElementId, delta: Vec2): Command =>
  transformElement(id, translation(delta));
