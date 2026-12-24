/**
 * Modify commands on a selection (M1.3): transform in place, or copy through one or more
 * transforms (copy, linear and polar array). One command, so one undo step, whatever the count.
 */
import { newElementId, type ElementId } from "../ids.ts";
import type { Element } from "../model/model.ts";
import { err, ok, type Result } from "../result.ts";
import type { Affine2 } from "../transform2.ts";
import { addElements } from "./bulk-element-commands.ts";
import { emptyChanges } from "./changes.ts";
import type { Command, CommandContext, CommandError } from "./command.ts";
import type { Model } from "../model/model.ts";

const mapped = (
  model: Model,
  context: CommandContext,
  id: ElementId,
  m: Affine2,
): Result<Element, CommandError> => {
  const existing = model.elements.get(id);
  if (existing === undefined) return err({ code: "element-not-found", id });
  return mappedElement(context, existing, m);
};

const mappedElement = (
  context: CommandContext,
  existing: Element,
  m: Affine2,
): Result<Element, CommandError> => {
  const transformed = context.registry.transform(existing.kind, existing.props, m);
  if (!transformed.ok) return transformed;
  const props = context.registry.validate(existing.kind, transformed.value);
  return props.ok ? ok({ ...existing, props: props.value }) : err(props.error);
};

/** Maps every element in `ids` through `m` (move, rotate, mirror, scale). */
export const transformElements = (ids: readonly ElementId[], m: Affine2): Command => ({
  type: "element.transform-many",
  apply: (model, context) => {
    const next = new Map(model.elements);
    const before: Element[] = [];
    for (const id of ids) {
      const element = mapped(model, context, id, m);
      if (!element.ok) return element;
      before.push(model.elements.get(id) as Element);
      next.set(id, element.value);
    }
    return ok({
      model: { ...model, elements: next },
      changes: { ...emptyChanges(), elements: { added: [], updated: [...ids], removed: [] } },
      inverse: restoreElements(before),
    });
  },
});

/** Puts elements back exactly as they were (inverse of an in-place transform). */
const restoreElements = (elements: readonly Element[]): Command => ({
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

/**
 * Copies every element in `ids` once per transform. The copy ids are fixed when the command is
 * made, so redo re-creates the same elements. `newId` makes ids deterministic in tests.
 */
export const copyElements = (
  ids: readonly ElementId[],
  transforms: readonly Affine2[],
  newId: () => ElementId = newElementId,
): { readonly command: Command; readonly copies: readonly ElementId[] } => {
  const copies = transforms.flatMap(() => ids.map(() => newId()));
  const command: Command = {
    type: "element.copy-many",
    apply: (model, context) => {
      const elements: Element[] = [];
      for (const [t, m] of transforms.entries()) {
        for (const [i, id] of ids.entries()) {
          const element = mapped(model, context, id, m);
          if (!element.ok) return element;
          elements.push({ ...element.value, id: copies[t * ids.length + i] as ElementId });
        }
      }
      return addElements(elements).apply(model, context);
    },
  };
  return { command, copies };
};

/**
 * Pastes elements kept on the clipboard (M5C.2), mapped through `m`, with new ids. They may no
 * longer be in the model (cut). A door or window whose wall is pasted with it moves to the new
 * wall; otherwise it keeps its host, which must still exist.
 */
export const pasteElements = (
  elements: readonly Element[],
  m: Affine2,
  newId: () => ElementId = newElementId,
): { readonly command: Command; readonly copies: readonly ElementId[] } => {
  const copies = elements.map(() => newId());
  const renamed = new Map(elements.map((e, i) => [e.id, copies[i] as ElementId]));
  const command: Command = {
    type: "element.paste-many",
    apply: (model, context) => {
      const pasted: Element[] = [];
      for (const [i, element] of elements.entries()) {
        const host = element.props["hostId"];
        const rehosted =
          typeof host === "string" && renamed.has(host as ElementId)
            ? { ...element, props: { ...element.props, hostId: renamed.get(host as ElementId) } }
            : element;
        const next = mappedElement(context, rehosted, m);
        if (!next.ok) return next;
        pasted.push({ ...next.value, id: copies[i] as ElementId });
      }
      return addElements(pasted).apply(model, context);
    },
  };
  return { command, copies };
};
