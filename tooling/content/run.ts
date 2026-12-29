/**
 * The content pipeline's command line (M8, ADR-062), run on a developer's machine:
 *
 *   pnpm content materials   fetch and build the materials
 *   pnpm content models      fetch, simplify and build the models
 *   pnpm content figures     draw the plants' illustrated figures from the built models
 *   pnpm content catalog     check everything built and write the catalog and the names
 *   pnpm content all         materials, models and catalog, in order
 *
 * `--only id,id` limits a step to some entries. Each step keeps its entries in
 * `.cache/content/built/`, so the catalog can be written again without fetching.
 */
import type { CatalogMaterial } from "../../packages/content/src/catalog-schema.ts";
import { readBuilt, writeBuilt } from "./built.ts";
import { inBatches, saveLock } from "./fetch.ts";
import { coverMaterial } from "./cover-material.ts";
import { fetchedMaterial } from "./material-build.ts";
import { physicalMaterial, sharedMaterial } from "./material-physical.ts";
import { MATERIALS } from "./sources/materials.ts";
import type { MaterialSource } from "./sources/source-types.ts";

const only = (): ReadonlySet<string> | undefined => {
  const at = process.argv.indexOf("--only");
  const list = at < 0 ? undefined : process.argv[at + 1];
  return list === undefined ? undefined : new Set(list.split(","));
};

/** How a material is built: baked from a grass scan, physical (glass), or from fetched maps. */
const builderOf = (source: MaterialSource): ((s: MaterialSource) => Promise<CatalogMaterial>) => {
  if (source.cover !== undefined) return coverMaterial;
  return source.from === undefined ? physicalMaterial : fetchedMaterial;
};

const buildOne = async (source: MaterialSource): Promise<CatalogMaterial | undefined> => {
  if (source.shares !== undefined) return undefined;
  const entry = await builderOf(source)(source);
  console.log(`material ${source.id}: ${(entry.bytes / 1024).toFixed(0)} KiB`);
  return entry;
};

const materials = async (): Promise<void> => {
  const wanted = only();
  const built = readBuilt<CatalogMaterial>("materials");
  const todo = MATERIALS.filter((m) => wanted === undefined || wanted.has(m.id));
  const done = await inBatches(todo, 3, async (source) => {
    try {
      return await buildOne(source);
    } catch (error) {
      console.error(`material ${source.id} failed: ${String(error)}`);
      return undefined;
    }
  });
  for (const entry of done) if (entry !== undefined) built.set(entry.id, entry);
  for (const source of MATERIALS) {
    const shared = source.shares === undefined ? undefined : built.get(source.shares);
    if (shared !== undefined) built.set(source.id, sharedMaterial(source, shared));
  }
  writeBuilt("materials", built);
  saveLock();
  console.log(`materials built: ${String(built.size)} of ${String(MATERIALS.length)}`);
};

const STEPS: Readonly<Record<string, () => Promise<void>>> = {
  materials,
  models: async () => {
    await (await import("./model-run.ts")).models(only());
  },
  figures: async () => {
    await (await import("./plant-figures.ts")).plantFigures(only());
  },
  catalog: async () => {
    (await import("./catalog-write.ts")).writeCatalog();
  },
};

const step = process.argv[2] ?? "all";
const order = step === "all" ? ["materials", "models", "catalog"] : [step];
for (const name of order) {
  const job = STEPS[name];
  if (job === undefined) throw new Error(`unknown step ${name}`);
  await job();
}
