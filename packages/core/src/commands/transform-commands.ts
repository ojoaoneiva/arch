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
import { restoreElements } from "./restore-elements.ts";
import { renamedProps } from "../bim/paint.ts";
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

const renamedCopy = (element: Element, renamed: ReadonlyMap<ElementId, ElementId>): Element => ({
  ...element,
  id: renamed.get(element.id) as ElementId,
  props: renamedProps(element.props, renamed),
});

/** Walls before the doors and windows they host: a host must exist when its opening arrives. */
const hostsFirst = (elements: readonly Element[]): readonly Element[] => {
  const hosted = (e: Element): boolean => e.props["hostId"] !== undefined;
  return [...elements.filter((e) => !hosted(e)), ...elements.filter(hosted)];
};

/**
 * Copies every element in `ids` once per transform. A door copied with its wall goes to the
 * wall's copy; alone, it stays on its wall. The copy ids are fixed when the command is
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
        const renamed = new Map(ids.map((id, i) => [id, copies[t * ids.length + i] as ElementId]));
        for (const id of ids) {
          const element = mapped(model, context, id, m);
          if (!element.ok) return element;
          elements.push(renamedCopy(element.value, renamed));
        }
      }
      return addElements(hostsFirst(elements)).apply(model, context);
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
      for (const element of elements) {
        const next = mappedElement(context, element, m);
        if (!next.ok) return next;
        pasted.push(renamedCopy(next.value, renamed));
      }
      return addElements(hostsFirst(pasted)).apply(model, context);
    },
  };
  return { command, copies };
};
