/**
 * The raw maps of a curated material, decoded (M8): from an ambientCG zip of 1K JPGs
 * (Color, NormalGL, Roughness, AmbientOcclusion, Displacement, Metalness) or from Poly
 * Haven's 1K JPGs (diffuse, OpenGL normal, ARM, displacement), with the asset's real size,
 * authors, page and preview.
 */
import { unzipSync } from "fflate";
import { decodeImage, type Pixels } from "./codecs.ts";
import { fetchFile } from "./fetch.ts";
import {
  ambientcgInfo,
  ambientcgPage,
  ambientcgThumb,
  ambientcgZip,
  polyhavenAuthors,
  polyhavenFiles,
  polyhavenInfo,
  polyhavenPage,
  polyhavenThumb,
} from "./sources-api.ts";
import type { MaterialSource } from "./sources/source-types.ts";

export interface RawMaps {
  readonly color: Pixels;
  readonly normal: Pixels | undefined;
  /** Ambient occlusion, roughness and metalness, each in the red channel of its own image. */
  readonly ao: Pixels | undefined;
  readonly roughness: Pixels | undefined;
  readonly metalness: Pixels | undefined;
  /** glTF's packed map (red AO, green roughness, blue metalness), when the source has it. */
  readonly arm: Pixels | undefined;
  readonly height: Pixels | undefined;
  /** Metres covered, when the source says (0 otherwise). */
  readonly size: number;
  readonly authors: readonly string[];
  readonly page: string;
  readonly thumb: Uint8Array;
}

const decodeMaybe = async (bytes: Uint8Array | undefined): Promise<Pixels | undefined> =>
  bytes === undefined ? undefined : decodeImage(bytes);

const fromAmbientcg = async (asset: string): Promise<RawMaps> => {
  const info = await ambientcgInfo(asset);
  const files = unzipSync(await ambientcgZip(info));
  const map = (suffix: string): Uint8Array | undefined =>
    Object.entries(files).find(([name]) => name.endsWith(`_${suffix}.jpg`))?.[1];
  const color = await decodeMaybe(map("Color"));
  if (color === undefined) throw new Error(`ambientCG ${asset} has no colour map`);
  return {
    color,
    normal: await decodeMaybe(map("NormalGL")),
    ao: await decodeMaybe(map("AmbientOcclusion")),
    roughness: await decodeMaybe(map("Roughness")),
    metalness: await decodeMaybe(map("Metalness")),
    arm: undefined,
    height: await decodeMaybe(map("Displacement")),
    size: Math.max(info.dimensionX, info.dimensionY) / 100,
    authors: ["ambientCG"],
    page: ambientcgPage(asset),
    thumb: await ambientcgThumb(info),
  };
};

const fromPolyhaven = async (asset: string): Promise<RawMaps> => {
  const [info, files] = await Promise.all([
    polyhavenInfo("textures", asset),
    polyhavenFiles(asset),
  ]);
  const jpg = async (kind: string): Promise<Pixels | undefined> => {
    const file = files[kind]?.["1k"]?.["jpg"];
    if (file === undefined) return undefined;
    return decodeImage(await fetchFile(file.url, `polyhaven/${asset}/${kind}-1k.jpg`, file.md5));
  };
  const color = await jpg("Diffuse");
  if (color === undefined) throw new Error(`Poly Haven ${asset} has no diffuse map`);
  return {
    color,
    normal: await jpg("nor_gl"),
    ao: undefined,
    roughness: undefined,
    metalness: undefined,
    arm: await jpg("arm"),
    height: await jpg("Displacement"),
    size: Math.max(...(info.dimensions ?? [0])) / 1000,
    authors: polyhavenAuthors(info),
    page: polyhavenPage(asset),
    thumb: await polyhavenThumb(asset),
  };
};

export const rawMaps = (source: MaterialSource): Promise<RawMaps> => {
  if (source.from === undefined) throw new Error(`${source.id} has nothing to fetch`);
  return source.from.source === "ambientcg"
    ? fromAmbientcg(source.from.asset)
    : fromPolyhaven(source.from.asset);
};
