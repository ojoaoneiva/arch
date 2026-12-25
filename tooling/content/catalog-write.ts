/**
 * The catalog step (M8, ADR-062): gathers what the materials and models steps built, adds the
 * run-time trees, checks the whole against the schema and the files on disk, and writes:
 *
 * - `packages/content/src/catalog.json`, read by the app;
 * - `packages/i18n/src/locales/<language>/content.json`, the names (key = the entry's id).
 *
 * A source entry that was not built stops the step: the catalog never lists a missing asset.
 */
import { existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  catalogSchema,
  type CatalogEntry,
  type CatalogMaterial,
  type CatalogModel,
  type CatalogSpecies,
  type MapFile,
} from "../../packages/content/src/catalog-schema.ts";
import { readBuilt } from "./built.ts";
import { PUBLIC } from "./material-build.ts";
import { MATERIALS } from "./sources/materials.ts";
import { MODELS } from "./sources/models.ts";
import type { Names } from "./sources/source-types.ts";
import { SPECIES } from "./sources/species.ts";

const CATALOG = join(process.cwd(), "packages", "content", "src", "catalog.json");
const LOCALES = join(process.cwd(), "packages", "i18n", "src", "locales");
const LANGUAGE: Readonly<Record<keyof Names, string>> = { pt: "pt-BR", en: "en", es: "es" };

const speciesEntry = (s: (typeof SPECIES)[number]): CatalogSpecies => ({
  kind: "species",
  id: s.id,
  category: s.category,
  tags: [...s.tags],
  source: {
    name: "ez-tree",
    url: "https://github.com/dgreenheck/ez-tree",
    asset: s.preset,
    authors: ["Daniel Greenheck"],
    license: "MIT",
  },
  species: s.species,
});

const mapsOf = (entry: CatalogMaterial): MapFile[] =>
  Object.values(entry.maps).filter((m): m is MapFile => m !== undefined);

const filesOf = (entry: CatalogEntry): string[] => {
  if (entry.kind === "species") return [];
  const own = entry.kind === "model" ? [entry.file] : mapsOf(entry).map((m) => m.file);
  return entry.thumb === undefined ? own : [...own, entry.thumb];
};

/** Every file the catalog names exists, and each map's size is the one recorded. */
const checkFiles = (entries: readonly CatalogEntry[]): void => {
  for (const entry of entries)
    for (const file of filesOf(entry))
      if (!existsSync(join(PUBLIC, file))) throw new Error(`${entry.id}: missing ${file}`);
  const maps = entries.flatMap((e) =>
    e.kind === "material" ? mapsOf(e).map((m) => ({ id: e.id, m })) : [],
  );
  for (const { id, m } of maps)
    if (statSync(join(PUBLIC, m.file)).size !== m.bytes)
      throw new Error(`${id}: ${m.file} changed after its build`);
};

const built = <T extends CatalogEntry>(step: string, ids: readonly string[]): T[] => {
  const done = readBuilt<T>(step);
  const missing = ids.filter((id) => !done.has(id));
  if (missing.length > 0) throw new Error(`not built (${step}): ${missing.join(", ")}`);
  return ids.map((id) => done.get(id) as T);
};

const writeNames = (): void => {
  const all = [...MATERIALS, ...MODELS, ...SPECIES];
  for (const [key, language] of Object.entries(LANGUAGE) as [keyof Names, string][]) {
    const names = Object.fromEntries(all.map((s) => [s.id, s.names[key]]));
    writeFileSync(join(LOCALES, language, "content.json"), `${JSON.stringify(names, null, 2)}\n`);
  }
};

export const writeCatalog = (): void => {
  const entries: CatalogEntry[] = [
    ...built<CatalogMaterial>(
      "materials",
      MATERIALS.map((m) => m.id),
    ),
    ...built<CatalogModel>(
      "models",
      MODELS.map((m) => m.id),
    ),
    ...SPECIES.map(speciesEntry),
  ];
  const ids = new Set(entries.map((e) => e.id));
  if (ids.size !== entries.length) throw new Error("two entries share an id");
  const catalog = catalogSchema.parse({ version: 1, entries });
  checkFiles(catalog.entries);
  writeFileSync(CATALOG, `${JSON.stringify(catalog)}\n`);
  writeNames();
  const bytes = catalog.entries.reduce((n, e) => n + ("bytes" in e ? e.bytes : 0), 0);
  console.log(
    `catalog: ${String(catalog.entries.length)} entries, ${(bytes / 2 ** 20).toFixed(1)} MiB of files`,
  );
};
