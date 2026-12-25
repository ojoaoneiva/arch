/**
 * The bundled catalog (M8, ADR-062), checked against its schema once, on first use, and indexed
 * by id. The files it names are served from the renderer's `content/` folder (relative URLs:
 * the app's own protocol in Electron, the dev server while developing).
 */
import data from "./catalog.json" with { type: "json" };
import {
  catalogSchema,
  type Catalog,
  type CatalogEntry,
  type CatalogMaterial,
  type CatalogModel,
  type CatalogSpecies,
} from "./catalog-schema.ts";

interface Indexed {
  readonly catalog: Catalog;
  readonly byId: ReadonlyMap<string, CatalogEntry>;
}

let indexed: Indexed | undefined;

/** Checks and indexes a catalog (the bundled one, or a test's). */
export const indexCatalog = (raw: unknown): Indexed => {
  const catalog = catalogSchema.parse(raw);
  return { catalog, byId: new Map(catalog.entries.map((e) => [e.id, e])) };
};

const bundled = (): Indexed => {
  indexed ??= indexCatalog(data);
  return indexed;
};

/** Every entry of the bundled library, in the curated order. */
export const libraryEntries = (): readonly CatalogEntry[] => bundled().catalog.entries;

export const libraryEntry = (id: string | undefined): CatalogEntry | undefined =>
  id === undefined ? undefined : bundled().byId.get(id);

export const materialEntry = (id: string | undefined): CatalogMaterial | undefined => {
  const entry = libraryEntry(id);
  return entry?.kind === "material" ? entry : undefined;
};

export const modelEntry = (id: string | undefined): CatalogModel | undefined => {
  const entry = libraryEntry(id);
  return entry?.kind === "model" ? entry : undefined;
};

export const speciesEntry = (id: string | undefined): CatalogSpecies | undefined => {
  const entry = libraryEntry(id);
  return entry?.kind === "species" ? entry : undefined;
};
