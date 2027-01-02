/** The BIM model: the single source of truth (CLAUDE.md rule 1). Immutable values only. */
import type { Phase } from "./phases.ts";
import type {
  AssetId,
  BlockId,
  ElementId,
  GroupId,
  LayerId,
  LevelId,
  ProjectId,
  SheetId,
  TypeId,
  ViewId,
} from "../ids.ts";
import type { Finish, MonochromeInk, ProjectInfo, Sheet, View } from "../views/views.ts";
import type { ProjectConcealed } from "./project-concealed.ts";
import type { Millimeters } from "../units.ts";

export interface Project {
  readonly id: ProjectId;
  readonly name: string;
  /** Site latitude in degrees (south negative), for the sun study (M2.7). */
  readonly latitude?: number | undefined;
  /**
   * Where north points on the plan: radians counterclockwise from the plan +Y axis. The project
   * has one north (doc 08); views never carry their own.
   */
  readonly north?: number | undefined;
  /** Title block fields (M3.5); empty fields when absent. */
  readonly info?: ProjectInfo | undefined;
  /** The finishes rooms are coded with (M3.8). */
  readonly finishes?: readonly Finish[] | undefined;
  /** Materials the designer imported (M8): their maps are the project's image assets. */
  readonly materials?: readonly ProjectMaterial[] | undefined;
  /** The ink of every view in the Monocromático style (M10.28); the default blue when absent. */
  readonly ink?: MonochromeInk | undefined;
  /** What the levels' plan and the working 3D view hide (M11.4). */
  readonly concealed?: ProjectConcealed | undefined;
}

/**
 * An imported material (M8, ADR-063): a colour map and, when given, a normal map and a
 * roughness map, all image assets of the project, laid one copy every `size` metres. Rooms
 * name it `asset:<colour asset id>` like a library material's id.
 */
export interface ProjectMaterial {
  readonly name: string;
  readonly color: AssetId;
  readonly normal?: AssetId | undefined;
  readonly roughnessMap?: AssetId | undefined;
  /** Metres one copy of the maps covers, across and along. */
  readonly size: readonly [number, number];
  readonly roughness: number;
  readonly metalness: number;
  /** The colour map's average (sRGB, 0 to 1): flat styles and plan. */
  readonly average: readonly [number, number, number];
}

/** Latitude used when the project has none: Brasília, a national default. */
export const DEFAULT_LATITUDE = -15.79;

export interface Level {
  readonly id: LevelId;
  readonly name: string;
  /** Elevation of the level above project zero, in millimetres. */
  readonly elevation: Millimeters;
  /**
   * The level this one repeats (pavimento tipo, M5C.8, ADR-055): it has no elements of its
   * own and every view draws the source level's elements here, at this elevation.
   */
  readonly repeats?: LevelId | undefined;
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

export { PHASES, type Phase } from "./phases.ts";

/** A placed element. `props` are validated by the element's registered definition. */
export interface Element {
  readonly id: ElementId;
  readonly kind: string;
  readonly levelId: LevelId;
  readonly props: Readonly<Record<string, unknown>>;
  readonly layerId?: LayerId | undefined;
  /** Elements sharing a group id are selected and edited together. */
  readonly groupId?: GroupId | undefined;
  readonly phase?: Phase | undefined;
}

/**
 * A type (doc 04 principle 1): parameters shared by every element that references it, such as
 * the layers of a wall type. `props` are validated by the type schema of the definition of `kind`.
 */
export interface ElementType {
  readonly id: TypeId;
  readonly kind: string;
  readonly name: string;
  readonly props: Readonly<Record<string, unknown>>;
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
/** A glTF binary imported into the content library (M8, ADR-063). */
export const GLB_MIME = "model/gltf-binary";
/**
 * Images, the triangles of imported 3D objects (M4.11, mesh/mesh-asset.ts) and imported glTF
 * models (M8).
 */
export type AssetMime = ImageMime | "model/vnd.grafita.mesh" | typeof GLB_MIME;

/**
 * A file kept inside the project (doc 04): for now base images (M1.7). The bytes are base64 so
 * snapshots, named versions and IPC carry them as plain text; the store keeps them as a BLOB.
 */
export interface ImageAsset {
  readonly id: AssetId;
  readonly mime: AssetMime;
  readonly data: string;
}

export interface Model {
  readonly project: Project;
  readonly levels: ReadonlyMap<LevelId, Level>;
  readonly elements: ReadonlyMap<ElementId, Element>;
  readonly layers: ReadonlyMap<LayerId, Layer>;
  readonly blocks: ReadonlyMap<BlockId, BlockDefinition>;
  readonly assets: ReadonlyMap<AssetId, ImageAsset>;
  readonly types: ReadonlyMap<TypeId, ElementType>;
  /** Saved views (M3.1): how to look at the model, never what it shows. */
  readonly views: ReadonlyMap<ViewId, View>;
  readonly sheets: ReadonlyMap<SheetId, Sheet>;
}

/** A new model; `types` seeds it with the project's standard types (the wall types). */
export const createModel = (project: Project, types: readonly ElementType[] = []): Model => ({
  project,
  levels: new Map(),
  elements: new Map(),
  layers: new Map(),
  blocks: new Map(),
  assets: new Map(),
  types: new Map(types.map((type) => [type.id, type] as const)),
  views: new Map(),
  sheets: new Map(),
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
