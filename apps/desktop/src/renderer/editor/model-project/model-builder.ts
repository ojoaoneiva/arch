/**
 * How the model project is built (M5B.8, M5C.10): fixed ids, so the project opens the same
 * every time, and a builder that appends elements to a level.
 */
import type { ModelSnapshot } from "@grafita/core";

export type SnapshotElement = ModelSnapshot["elements"][number];

export const uuid = (group: number, n: number): string =>
  `00000000-0000-4000-8${String(group).padStart(3, "0")}-${n.toString(16).padStart(12, "0")}`;

/** The pavimento tipo: the apartments are drawn on it and the typical floors repeat it. */
export const LEVEL = uuid(1, 2);

export const point = (x: number, y: number): { x: number; y: number } => ({ x, y });

export interface Builder {
  readonly elements: SnapshotElement[];
  readonly next: () => string;
}

export const newBuilder = (): Builder => {
  let n = 0;
  return {
    elements: [],
    next: () => {
      n += 1;
      return uuid(3, n);
    },
  };
};

export const add = (b: Builder, kind: string, props: object, levelId = LEVEL): string => {
  const id = b.next();
  b.elements.push({ id, kind, levelId, props: props as Record<string, unknown> });
  return id;
};
