/**
 * A ground cover's catalog entry and files (M9): its scan fetched at 4k, baked into one
 * seamless square (cover-bake.ts), written as colour 1024 px, normal and ORM 512 px.
 */
import type { CatalogMaterial } from "../../packages/content/src/catalog-schema.ts";
import { encodeWebp, fitWithin } from "./codecs.ts";
import { bakeCover, clumpsOf } from "./cover-bake.ts";
import { averageOf, base, webpMap, writePublic } from "./material-build.ts";
import { polyhavenModel } from "./model-run.ts";
import { polyhavenAlphas } from "./polyhaven-alpha.ts";
import { polyhavenAuthors, polyhavenInfo, polyhavenPage } from "./sources-api.ts";
import type { MaterialSource } from "./sources/source-types.ts";

export const coverMaterial = async (source: MaterialSource): Promise<CatalogMaterial> => {
  const cover = source.cover;
  if (cover === undefined) throw new Error(`${source.id} is not a ground cover`);
  const doc = await polyhavenModel(cover.asset, "4k");
  const clumps = await clumpsOf(doc, await polyhavenAlphas(cover.asset, "4k"), cover.skip ?? []);
  const baked = bakeCover(clumps, { size: cover.size, pixels: 1024, seed: 7 });
  const dir = `content/materials/${source.id}`;
  const maps = {
    color: await webpMap(`${dir}/color.webp`, baked.color, 1024, 78),
    normal: await webpMap(`${dir}/normal.webp`, baked.normal, 512, 75),
    orm: await webpMap(`${dir}/orm.webp`, baked.orm, 512, 85),
  };
  const thumb = `content/thumbs/${source.id}.webp`;
  const thumbBytes = writePublic(
    thumb,
    await encodeWebp(fitWithin(baked.color, 192), { quality: 78 }),
  );
  const info = await polyhavenInfo("models", cover.asset);
  return {
    ...base(source),
    source: {
      name: "polyhaven",
      url: polyhavenPage(cover.asset),
      asset: cover.asset,
      authors: polyhavenAuthors(info).slice(0, 8),
      license: "CC0-1.0",
    },
    thumb,
    size: [cover.size, cover.size],
    maps,
    has: { ao: true, metalness: false, height: false },
    color: [0, 1, 2].map((c) => averageOf(baked.color, c, true)) as [number, number, number],
    roughness: averageOf(baked.orm, 1, false),
    metalness: 0,
    bytes: Object.values(maps).reduce((n, m) => n + m.bytes, 0) + thumbBytes,
  };
};
