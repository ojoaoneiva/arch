/** The BIM model: the single source of truth (CLAUDE.md rule 1). Immutable values only. */
import type { AssetId, BlockId, ElementId, GroupId, LayerId, LevelId, ProjectId } from "../ids.ts";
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

/**
 * A drawing layer (M1.4): organises 2D content like the CAD layers architects know. An element
 * without a layer is on the default layer, which is always visible and unlocked.
 */
export interface Layer {
  readonly id: LayerId;
  readonly name: string;
  readonly visible: boolean;
  readonly locked: boolean;
}

/** A placed element. `props` are validated by the element's registered definition. */
export interface Element {
  readonly id: ElementId;
  readonly kind: string;
  readonly levelId: LevelId;
  readonly props: Readonly<Record<string, unknown>>;
  readonly layerId?: LayerId | undefined;
  /** Elements sharing a group id are selected and edited together. */
  readonly groupId?: GroupId | undefined;
}

/** One piece of a block definition, in the block's own coordinates (origin = base point). */
export interface BlockPart {
  readonly kind: string;
  readonly props: Readonly<Record<string, unknown>>;
}

/** A reusable drawing (a sofa, a sink) placed by block-insert elements. */
export interface BlockDefinition {
  readonly id: BlockId;
  readonly name: string;
  readonly parts: readonly BlockPart[];
}

export type ImageMime = "image/png" | "image/jpeg";

/**
 * A file kept inside the project (doc 04): for now base images (M1.7). The bytes are base64 so
 * snapshots, named versions and IPC carry them as plain text; the store keeps them as a BLOB.
 */
export interface ImageAsset {
  readonly id: AssetId;
  readonly mime: ImageMime;
  readonly data: string;
}

export interface Model {
  readonly project: Project;
  readonly levels: ReadonlyMap<LevelId, Level>;
  readonly elements: ReadonlyMap<ElementId, Element>;
  readonly layers: ReadonlyMap<LayerId, Layer>;
  readonly blocks: ReadonlyMap<BlockId, BlockDefinition>;
  readonly assets: ReadonlyMap<AssetId, ImageAsset>;
}

export const createModel = (project: Project): Model => ({
  project,
  levels: new Map(),
  elements: new Map(),
  layers: new Map(),
  blocks: new Map(),
  assets: new Map(),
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
