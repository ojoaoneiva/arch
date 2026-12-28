/**
 * Turns a curated material into its catalog entry and files (M8, ADR-062):
 *
 * - colour: up to 1024 px, WebP (sRGB);
 * - normal: up to 1024 px, WebP, OpenGL convention (green up), as three.js reads it;
 * - ORM: up to 512 px, WebP, red AO, green roughness, blue metalness (glTF packing; a map
 *   the source lacks is plain: no occlusion, mid roughness, not metal);
 * - height: up to 512 px, WebP, where the source has a displacement map.
 *
 * Roughness and occlusion vary slowly across a surface, so half the colour's resolution
 * keeps them (and saves a third of the bytes). The averages feed the flat styles and plan.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type {
  CatalogMaterial,
  MapFile,
  MaterialCategory,
} from "../../packages/content/src/catalog-schema.ts";
import { decodeImage, encodeWebp, fitWithin, type Pixels } from "./codecs.ts";
import { rawMaps, type RawMaps } from "./material-maps.ts";
import type { MaterialSource } from "./sources/source-types.ts";

export const PUBLIC = join(process.cwd(), "packages", "content", "public");

const DEFAULT_SIZE: Readonly<Record<MaterialCategory, number>> = {
  wood: 1,
  "wood-floor": 2,
  concrete: 2,
  "burnt-cement": 2,
  stone: 1.5,
  marble: 1.5,
  granite: 1,
  porcelain: 2,
  ceramic: 1,
  metal: 1,
  glass: 1,
  paint: 2,
  fabric: 0.4,
  "ground-cover": 1,
  other: 2,
};

/** Surfaces whose relief is fine noise: a 512 px normal map keeps it at a third of the bytes. */
const FINE_RELIEF: ReadonlySet<MaterialCategory> = new Set([
  "paint",
  "concrete",
  "burnt-cement",
  "metal",
  "fabric",
]);

export const writePublic = (file: string, bytes: Uint8Array): number => {
  const path = join(PUBLIC, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
  return bytes.length;
};

export const webpMap = async (
  file: string,
  pixels: Pixels,
  max: number,
  quality: number,
): Promise<MapFile> => {
  const fitted = fitWithin(pixels, max);
  return {
    file,
    bytes: writePublic(file, await encodeWebp(fitted, { quality })),
    pixels: fitted.width,
  };
};

/** Red channel of `p` at the relative position (u, v), or `fallback` without a map. */
const sample = (p: Pixels | undefined, u: number, v: number, fallback: number): number => {
  if (p === undefined) return fallback;
  const x = Math.min(p.width - 1, Math.floor(u * p.width));
  const y = Math.min(p.height - 1, Math.floor(v * p.height));
  return p.data[(y * p.width + x) * 4] ?? fallback;
};

/** The packed ORM map from separate maps (or the source's own ARM). */
export const packOrm = (raw: Pick<RawMaps, "ao" | "roughness" | "metalness" | "arm">): Pixels => {
  if (raw.arm !== undefined) return raw.arm;
  const size = 512;
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const [u, v] = [(x + 0.5) / size, (y + 0.5) / size];
      const at = (y * size + x) * 4;
      data[at] = sample(raw.ao, u, v, 255);
      data[at + 1] = sample(raw.roughness, u, v, 160);
      data[at + 2] = sample(raw.metalness, u, v, 0);
      data[at + 3] = 255;
    }
  return { width: size, height: size, data };
};

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Average of channel `c` (0 to 1), every 7th pixel; colour channels averaged as light. */
export const averageOf = (p: Pixels, c: number, srgb: boolean): number => {
  let [sum, count] = [0, 0];
  for (let i = c; i < p.data.length; i += 4 * 7) {
    const value = (p.data[i] ?? 0) / 255;
    sum += srgb ? toLinear(value) : value;
    count += 1;
  }
  const mean = count === 0 ? 0 : sum / count;
  return Math.round((srgb ? toSrgb(mean) : mean) * 1000) / 1000;
};

/** A source's 256 px preview as a 192 px WebP that keeps its clear background. */
export const writeThumb = async (file: string, preview: Uint8Array): Promise<number> => {
  const pixels = fitWithin(await decodeImage(preview), 192);
  return writePublic(file, await encodeWebp(pixels, { quality: 78, alpha: true }));
};

type Base = Pick<CatalogMaterial, "kind" | "id" | "category" | "tags" | "pattern" | "tint">;

export const base = (source: MaterialSource): Base => ({
  kind: "material" as const,
  id: source.id,
  category: source.category,
  tags: [...(source.tags ?? [])],
  ...(source.pattern === undefined ? {} : { pattern: source.pattern }),
  ...(source.tint === undefined ? {} : { tint: [...source.tint] as [number, number, number] }),
});

/** The maps as WebP: colour and normal at 1024 (normal 512 for fine relief), ORM and height at 512. */
const mapFiles = async (
  source: MaterialSource,
  raw: RawMaps,
  orm: Pixels,
): Promise<CatalogMaterial["maps"]> => {
  const dir = `content/materials/${source.id}`;
  const normalSize = FINE_RELIEF.has(source.category) ? 512 : 1024;
  const normal =
    raw.normal === undefined
      ? undefined
      : await webpMap(`${dir}/normal.webp`, raw.normal, normalSize, 82);
  const height =
    raw.height === undefined ? undefined : await webpMap(`${dir}/height.webp`, raw.height, 512, 80);
  return {
    color: await webpMap(`${dir}/color.webp`, raw.color, 1024, 80),
    ...(normal === undefined ? {} : { normal }),
    orm: await webpMap(`${dir}/orm.webp`, orm, 512, 85),
    ...(height === undefined ? {} : { height }),
  };
};

const hasOf = (raw: RawMaps): CatalogMaterial["has"] => ({
  ao: raw.ao !== undefined || raw.arm !== undefined,
  metalness: raw.metalness !== undefined || raw.arm !== undefined,
  height: raw.height !== undefined,
});

/** A material with fetched textures. */
export const fetchedMaterial = async (source: MaterialSource): Promise<CatalogMaterial> => {
  const raw = await rawMaps(source);
  const orm = packOrm(raw);
  const maps = await mapFiles(source, raw, orm);
  const thumb = `content/thumbs/${source.id}.webp`;
  const thumbBytes = await writeThumb(thumb, raw.thumb);
  const size = source.size ?? (raw.size > 0 ? raw.size : DEFAULT_SIZE[source.category]);
  const sourceName = source.from?.source ?? "ambientcg";
  return {
    ...base(source),
    source: {
      name: sourceName,
      url: raw.page,
      asset: source.from?.asset ?? source.id,
      authors: [...raw.authors].slice(0, 8),
      license: "CC0-1.0",
    },
    thumb,
    size: [size, size],
    maps,
    has: hasOf(raw),
    color: [
      averageOf(raw.color, 0, true),
      averageOf(raw.color, 1, true),
      averageOf(raw.color, 2, true),
    ],
    roughness: averageOf(orm, 1, false),
    metalness: averageOf(orm, 2, false),
    bytes: Object.values(maps).reduce((n, m) => n + (m?.bytes ?? 0), 0) + thumbBytes,
  };
};
