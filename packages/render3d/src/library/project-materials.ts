/**
 * Materials the designer imported into the project (M8, ADR-063) in the realistic views: the
 * project keeps each one's images as assets (colour, and a normal and a roughness map when
 * given) and its size, roughness and metalness; here it becomes an entry like the catalog's,
 * its maps read from `data:` addresses (the page's policy allows images from data, and the
 * bytes never leave the machine). A roughness map stands in for the catalog's packed ORM map:
 * a grey image has its roughness in every channel, green included.
 *
 * The views know the open project's materials through `setProjectMaterials`, set by the
 * editor whenever the project changes. A material is named by its colour image's asset, so a
 * name never comes back with other images: what a view resolved stays right.
 */
import { importedAsset, type AssetId, type Model, type ProjectMaterial } from "@grafita/core";
import type { CatalogMaterial, MapFile } from "@grafita/content";

type Resolve = (id: string) => CatalogMaterial | undefined;

const mapOf = (model: Model, id: AssetId | undefined): MapFile | undefined => {
  const asset = id === undefined ? undefined : model.assets.get(id);
  if (asset === undefined || !asset.mime.startsWith("image/")) return undefined;
  const bytes = Math.floor((asset.data.length * 3) / 4);
  return { file: `data:${asset.mime};base64,${asset.data}`, bytes, pixels: 0 };
};

const materialOf = (model: Model, id: string): ProjectMaterial | undefined => {
  const asset = importedAsset(id);
  return asset === undefined ? undefined : model.project.materials?.find((p) => p.color === asset);
};

const optional = (
  key: "normal" | "orm",
  map: MapFile | undefined,
): Partial<Record<string, MapFile>> => (map === undefined ? {} : { [key]: map });

/** The project's material `asset:<uuid>` as a catalog entry, or undefined. */
export const projectMaterialEntry = (model: Model, id: string): CatalogMaterial | undefined => {
  const m = materialOf(model, id);
  const color = m === undefined ? undefined : mapOf(model, m.color);
  if (m === undefined || color === undefined) return undefined;
  const normal = mapOf(model, m.normal);
  const orm = mapOf(model, m.roughnessMap);
  return {
    kind: "material",
    id,
    category: "other",
    tags: [],
    source: { name: "grafita", asset: id, authors: [], license: "own" },
    size: [m.size[0], m.size[1]],
    maps: { color, ...optional("normal", normal), ...optional("orm", orm) },
    has: { ao: false, metalness: false, height: false },
    color: [m.average[0], m.average[1], m.average[2]],
    roughness: m.roughness,
    metalness: m.metalness,
    bytes: color.bytes + (normal?.bytes ?? 0) + (orm?.bytes ?? 0),
  };
};

let resolve: Resolve = () => undefined;

/** The open project's materials, for the views built from now on. */
export const setProjectMaterials = (model: Model | undefined): void => {
  resolve = model === undefined ? () => undefined : (id) => projectMaterialEntry(model, id);
};

export const projectMaterial = (id: string): CatalogMaterial | undefined => resolve(id);
