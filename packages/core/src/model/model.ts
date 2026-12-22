/** The BIM model: the single source of truth (CLAUDE.md rule 1). Immutable values only. */
import type { ElementId, LevelId, ProjectId } from "../ids.ts";
import type { Millimeters } from "../units.ts";

export interface Project {
  readonly id: ProjectId;
  readonly name: string;
}

export interface Level {
  readonly id: LevelId;
  readonly name: string;
  /** Elevation of the level above project zero, in millimetres. */
  readonly elevation: Millimeters;
}

/** A placed element. `props` are validated by the element's registered definition. */
export interface Element {
  readonly id: ElementId;
  readonly kind: string;
  readonly levelId: LevelId;
  readonly props: Readonly<Record<string, unknown>>;
}

export interface Model {
  readonly project: Project;
  readonly levels: ReadonlyMap<LevelId, Level>;
  readonly elements: ReadonlyMap<ElementId, Element>;
}

export const createModel = (project: Project): Model => ({
  project,
  levels: new Map(),
  elements: new Map(),
});

/** Returns a new map with `key` set; the original is untouched. */
export const withEntry = <K, V>(map: ReadonlyMap<K, V>, key: K, value: V): ReadonlyMap<K, V> =>
  new Map(map).set(key, value);

/** Returns a new map without `key`; the original is untouched. */
export const withoutEntry = <K, V>(map: ReadonlyMap<K, V>, key: K): ReadonlyMap<K, V> => {
  const next = new Map(map);
  next.delete(key);
  return next;
};
