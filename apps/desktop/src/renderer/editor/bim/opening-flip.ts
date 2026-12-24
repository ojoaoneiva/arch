/**
 * Space flips an opening (M5B.12): a door or window has four ways to sit in its wall, from the
 * side its leaves open to (left or right of the wall) and the jamb that carries the hinge
 * (start or end). Each press moves to the next, one undo step for the whole selection.
 */
import {
  DOOR,
  setElementProps,
  transaction,
  WINDOW,
  type Command,
  type ElementId,
  type Model,
} from "@grafita/core";

export interface Orientation {
  readonly side: "left" | "right";
  readonly hinge: "start" | "end";
}

/** The four orientations, in the order Space walks through them. */
export const ORIENTATIONS: readonly Orientation[] = [
  { side: "left", hinge: "start" },
  { side: "left", hinge: "end" },
  { side: "right", hinge: "end" },
  { side: "right", hinge: "start" },
];

/** The orientation after `current` (an unknown one starts the cycle). */
export const nextOrientation = (current: Partial<Orientation>): Orientation => {
  const at = ORIENTATIONS.findIndex((o) => o.side === current.side && o.hinge === current.hinge);
  return ORIENTATIONS[(at + 1) % ORIENTATIONS.length] as Orientation;
};

const FLIPPABLE: ReadonlySet<string> = new Set([DOOR, WINDOW]);

/** Flips every selected door and window; undefined when the selection has none. */
export const flipOpenings = (
  model: Model,
  selection: ReadonlySet<ElementId>,
): Command | undefined => {
  const commands = [...selection].flatMap((id) => {
    const element = model.elements.get(id);
    if (element === undefined || !FLIPPABLE.has(element.kind)) return [];
    const next = nextOrientation(element.props);
    return [setElementProps(id, { ...element.props, ...next })];
  });
  return commands.length === 0 ? undefined : transaction("flip-openings", commands);
};
