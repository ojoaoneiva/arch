/** What a command changed, so derived views recompute only the affected entities (doc 03). */
import type { ElementId, LevelId } from "../ids.ts";

export interface EntityChanges<Id> {
  readonly added: readonly Id[];
  readonly updated: readonly Id[];
  readonly removed: readonly Id[];
}

export interface ChangeSet {
  readonly levels: EntityChanges<LevelId>;
  readonly elements: EntityChanges<ElementId>;
}

const none = <Id>(): EntityChanges<Id> => ({ added: [], updated: [], removed: [] });

export const emptyChanges = (): ChangeSet => ({ levels: none(), elements: none() });

export const levelChange = (kind: keyof EntityChanges<LevelId>, id: LevelId): ChangeSet => ({
  ...emptyChanges(),
  levels: { ...none<LevelId>(), [kind]: [id] },
});

export const elementChange = (kind: keyof EntityChanges<ElementId>, id: ElementId): ChangeSet => ({
  ...emptyChanges(),
  elements: { ...none<ElementId>(), [kind]: [id] },
});

const unique = <T>(items: readonly T[]): readonly T[] => [...new Set(items)];

const mergeEntity = <Id>(a: EntityChanges<Id>, b: EntityChanges<Id>): EntityChanges<Id> => ({
  added: unique([...a.added, ...b.added]),
  updated: unique([...a.updated, ...b.updated]),
  removed: unique([...a.removed, ...b.removed]),
});

/** Union of two change sets (used by transactions). */
export const mergeChanges = (a: ChangeSet, b: ChangeSet): ChangeSet => ({
  levels: mergeEntity(a.levels, b.levels),
  elements: mergeEntity(a.elements, b.elements),
});
