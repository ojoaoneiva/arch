/** Tells a double click on one element: two presses on it, soon and in about the same place. */
import type { ElementId, Vec2 } from "@grafita/core";

/** Two clicks on the same thing this close (ms) are a double click. */
export const PICK_DOUBLE_MS = 400;

export interface DoubleClick {
  /** Records a press on `id` (undefined: on nothing) and tells whether it completes a double. */
  readonly press: (id: ElementId | undefined, at: Vec2, slop: number) => boolean;
  readonly reset: () => void;
}

export const createDoubleClick = (clock: () => number): DoubleClick => {
  let last: { readonly id: ElementId; readonly time: number; readonly at: Vec2 } | undefined;
  return {
    press: (id, at, slop) => {
      const double =
        id !== undefined &&
        last?.id === id &&
        clock() - last.time <= PICK_DOUBLE_MS &&
        Math.hypot(at.x - last.at.x, at.y - last.at.y) <= slop;
      last = id === undefined || double ? undefined : { id, time: clock(), at };
      return double;
    },
    reset: () => {
      last = undefined;
    },
  };
};
