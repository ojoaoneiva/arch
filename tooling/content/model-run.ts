/**
 * The models step (M8): fetches each curated model (Poly Haven glTF at 1k, every file
 * checked against its MD5) or runs its generator, builds the file and the catalog entry.
 */
import { join } from "node:path";
import { NodeIO, type Document } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptSimplifier } from "meshoptimizer";
import type { CatalogModel, ModelCategory } from "../../packages/content/src/catalog-schema.ts";
import { CACHE, fetchFile, inBatches, saveLock } from "./fetch.ts";
import { writePublic, writeThumb } from "./material-build.ts";
import { encodeWebp } from "./codecs.ts";
import { authoredDocument, authoredLevels } from "./authored-model.ts";
import { processModel } from "./model-process.ts";
import { readBuilt, writeBuilt } from "./built.ts";
import {
  polyhavenAuthors,
  polyhavenFiles,
  polyhavenInfo,
  polyhavenPage,
  polyhavenThumb,
} from "./sources-api.ts";
import { MODELS } from "./sources/models.ts";
import type { ModelSource } from "./sources/source-types.ts";

/** Triangles of the closest level of detail, by category (a curated budget overrides). */
const BUDGET: Readonly<Record<ModelCategory, number>> = {
  tree: 60_000,
  palm: 30_000,
  shrub: 20_000,
  plant: 16_000,
  flower: 8000,
  grass: 8000,
  furniture: 20_000,
  lighting: 16_000,
  decor: 8000,
  landscape: 12_000,
  urban: 16_000,
};

const OUTDOOR_WIND: Partial<Record<ModelCategory, number>> = {
  tree: 0.035,
  palm: 0.05,
  shrub: 0.03,
  flower: 0.04,
  grass: 0.06,
};

const VEGETATION: ReadonlySet<ModelCategory> = new Set([
  "tree",
  "palm",
  "shrub",
  "plant",
  "flower",
  "grass",
]);

const io = (): NodeIO => new NodeIO().registerExtensions(ALL_EXTENSIONS);

/** Downloads a Poly Haven model's glTF and every file it names, keeping their paths. */
export const polyhavenModel = async (asset: string, resolution: "1k" | "4k"): Promise<Document> => {
  const files = await polyhavenFiles(asset);
  const gltf = files["gltf"]?.[resolution]?.["gltf"];
  if (gltf === undefined) throw new Error(`Poly Haven ${asset} has no ${resolution} glTF`);
  const dir = `polyhaven/${asset}/${resolution === "1k" ? "model" : "model-4k"}`;
  await fetchFile(gltf.url, `${dir}/${asset}.gltf`, gltf.md5);
  for (const [path, file] of Object.entries(gltf.include ?? {}))
    await fetchFile(file.url, `${dir}/${path}`, file.md5);
  return io().read(join(CACHE, dir, `${asset}.gltf`));
};

const documentOf = async (source: ModelSource): Promise<Document> => {
  if ("asset" in source.from) return polyhavenModel(source.from.asset, "1k");
  if ("authored" in source.from) return authoredDocument(source.from.authored);
  const { generate } = await import("./generators/generators.ts");
  return generate(source.from.generator);
};

const sourceInfo = async (source: ModelSource): Promise<CatalogModel["source"]> => {
  if (!("asset" in source.from)) {
    const asset = "authored" in source.from ? source.from.authored : source.from.generator;
    return { name: "grafita", asset, authors: [], license: "own" };
  }
  const info = await polyhavenInfo("models", source.from.asset);
  return {
    name: "polyhaven",
    url: polyhavenPage(source.from.asset),
    asset: source.from.asset,
    authors: polyhavenAuthors(info).slice(0, 8),
    license: "CC0-1.0",
  };
};

/** Poly Haven's own render of the model, as its thumbnail; generated models have none. */
const thumbOf = async (source: ModelSource): Promise<string | undefined> => {
  if (!("asset" in source.from)) return undefined;
  const thumb = `content/thumbs/${source.id}.webp`;
  await writeThumb(thumb, await polyhavenThumb(source.from.asset));
  return thumb;
};

/** A generated plant's picture of each variant, drawn before the model step reduces it. */
const variantThumbs = async (source: ModelSource, doc: Document): Promise<string[]> => {
  if ("asset" in source.from) return [];
  const { plantThumbs } = await import("./generators/plant-thumbs.ts");
  // An authored model's nodes are the levels of one plant: the closest is its picture.
  const pictures = (await plantThumbs(doc)).slice(0, "authored" in source.from ? 1 : undefined);
  return Promise.all(
    pictures.map(async (pixels, i) => {
      const file = `content/thumbs/${source.id}-${String(i)}.webp`;
      writePublic(file, await encodeWebp(pixels, { quality: 80, alpha: true }));
      return file;
    }),
  );
};

/** How a placed model moves and shines: wind and variation outdoors, light from lamps. */
const behaviourOf = (
  source: ModelSource,
  variants: readonly CatalogModel["variants"][number][],
): Pick<CatalogModel, "wind" | "vary" | "emitter"> => {
  const wind = OUTDOOR_WIND[source.category];
  const tallest = Math.max(...variants.map((v) => v.size[2]));
  const lamp = source.category === "lighting" || source.emitter !== undefined;
  return {
    ...(wind === undefined ? {} : { wind }),
    ...(VEGETATION.has(source.category) ? { vary: { scale: [0.85, 1.15], hue: 0.05 } } : {}),
    ...(lamp ? { emitter: { height: source.emitter ?? Math.round(tallest * 0.85) } } : {}),
  };
};

const buildModel = async (source: ModelSource): Promise<CatalogModel> => {
  const doc = await documentOf(source);
  const pictures = await variantThumbs(source, doc);
  const processed = await processModel(doc, {
    nodes: source.nodes,
    split: source.split === true,
    height: source.height,
    budget: source.budget ?? BUDGET[source.category],
    textureMax: source.textureMax ?? 1024,
    levels: "authored" in source.from ? authoredLevels(doc) : undefined,
  });
  const file = `content/models/${source.id}.glb`;
  const bytes = writePublic(file, await io().writeBinary(doc));
  const variants = processed.map((v, i) =>
    pictures[i] === undefined ? v : { ...v, thumb: pictures[i] },
  );
  const thumb = (await thumbOf(source)) ?? pictures[0];
  return {
    kind: "model",
    id: source.id,
    category: source.category,
    tags: [...(source.tags ?? [])],
    source: await sourceInfo(source),
    ...(thumb === undefined ? {} : { thumb }),
    file,
    bytes,
    variants,
    ...behaviourOf(source, variants),
    ...("authored" in source.from ? { authored: true } : {}),
    mount: source.mount ?? "floor",
  };
};

export const models = async (wanted: ReadonlySet<string> | undefined): Promise<void> => {
  await MeshoptSimplifier.ready;
  const built = readBuilt<CatalogModel>("models");
  const todo = MODELS.filter((m) => wanted === undefined || wanted.has(m.id));
  await inBatches(todo, 2, async (source) => {
    try {
      const entry = await buildModel(source);
      built.set(entry.id, entry);
      const tris = entry.variants.map((v) => v.triangles.join("/")).join(" ");
      console.log(`model ${source.id}: ${(entry.bytes / 1024).toFixed(0)} KiB, ${tris}`);
    } catch (error) {
      console.error(`model ${source.id} failed: ${String(error)}`);
    }
  });
  writeBuilt("models", built);
  saveLock();
  console.log(`models built: ${String(built.size)} of ${String(MODELS.length)}`);
};
