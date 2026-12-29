import type { ElementId } from "@grafita/core";

/**
 * The selection after a click in 3D (M5C.3): the element hit alone, or nothing on empty space;
 * with Shift the element joins the selection, or leaves it if it was there, and empty space
 * keeps the selection as it is.
 */
export const clickSelection = (
  current: ReadonlySet<ElementId>,
  hit: ElementId | undefined,
  additive: boolean,
): readonly ElementId[] => {
  if (!additive) return hit === undefined ? [] : [hit];
  if (hit === undefined) return [...current];
  return current.has(hit) ? [...current].filter((id) => id !== hit) : [...current, hit];
};
