/**
 * What the pipeline asks the two sources (M8, ADR-062): Poly Haven's public API
 * (api.polyhaven.com: asset lists, authors, real dimensions, file URLs with MD5) and
 * ambientCG's (ambientcg.com/api/v2: dimensions, zips of 1K JPG maps, previews). Both
 * publish everything under CC0; the licence is recorded per asset in the catalog anyway.
 */
import { fetchFile, fetchJson } from "./fetch.ts";

const PH_API = "https://api.polyhaven.com";

interface PhAsset {
  readonly name: string;
  readonly authors?: Readonly<Record<string, string>>;
  readonly dimensions?: readonly number[];
  readonly categories?: readonly string[];
}

export interface PhFile {
  readonly url: string;
  readonly md5: string;
  readonly size: number;
  readonly include?: Readonly<Record<string, { url: string; md5: string; size: number }>>;
}

type PhFiles = Record<string, Record<string, Record<string, PhFile>> | undefined>;

const phLists = new Map<string, Promise<Record<string, PhAsset>>>();

/** Poly Haven's metadata of an asset (models and textures have separate lists). */
export const polyhavenInfo = async (
  kind: "models" | "textures",
  asset: string,
): Promise<PhAsset> => {
  const list =
    phLists.get(kind) ??
    fetchJson<Record<string, PhAsset>>(`${PH_API}/assets?t=${kind}`, `meta/ph-${kind}.json`);
  phLists.set(kind, list);
  const info = (await list)[asset];
  if (info === undefined) throw new Error(`Poly Haven has no ${kind} asset ${asset}`);
  return info;
};

export const polyhavenFiles = (asset: string): Promise<PhFiles> =>
  fetchJson<PhFiles>(`${PH_API}/files/${asset}`, `meta/ph-files-${asset}.json`);

export const polyhavenAuthors = (info: PhAsset): string[] => Object.keys(info.authors ?? {});

export const polyhavenPage = (asset: string): string => `https://polyhaven.com/a/${asset}`;

/** Poly Haven's 256 px preview (a rendered sphere or the model on a clear background). */
export const polyhavenThumb = (asset: string): Promise<Uint8Array> =>
  fetchFile(
    `https://cdn.polyhaven.com/asset_img/thumbs/${asset}.png?width=256&height=256`,
    `polyhaven/${asset}/thumb.png`,
  );

interface AcgDownload {
  readonly attribute: string;
  readonly fullDownloadPath: string;
  readonly size: number;
}

interface AcgAsset {
  readonly assetId: string;
  readonly dimensionX: number;
  readonly dimensionY: number;
  readonly previewImage?: Readonly<Record<string, string>>;
  readonly downloadFolders: {
    readonly default: {
      readonly downloadFiletypeCategories: { readonly zip: { readonly downloads: AcgDownload[] } };
    };
  };
}

export const ambientcgInfo = async (asset: string): Promise<AcgAsset> => {
  const query = `id=${asset}&include=downloadData,dimensionsData,imageData`;
  const found = await fetchJson<{ foundAssets: AcgAsset[] }>(
    `https://ambientcg.com/api/v2/full_json?${query}`,
    `meta/acg-${asset}.json`,
  );
  const info = found.foundAssets.find((a) => a.assetId === asset);
  if (info === undefined) throw new Error(`ambientCG has no asset ${asset}`);
  return info;
};

/** The zip of an ambientCG material's 1K JPG maps. */
export const ambientcgZip = async (info: AcgAsset): Promise<Uint8Array> => {
  const zip = info.downloadFolders.default.downloadFiletypeCategories.zip.downloads.find(
    (d) => d.attribute === "1K-JPG",
  );
  if (zip === undefined) throw new Error(`ambientCG ${info.assetId} has no 1K JPG zip`);
  return fetchFile(zip.fullDownloadPath, `ambientcg/${info.assetId}/1k-jpg.zip`);
};

export const ambientcgThumb = (info: AcgAsset): Promise<Uint8Array> => {
  const url = info.previewImage?.["256-PNG"];
  if (url === undefined) throw new Error(`ambientCG ${info.assetId} has no preview`);
  return fetchFile(url, `ambientcg/${info.assetId}/thumb.png`);
};

export const ambientcgPage = (asset: string): string => `https://ambientcg.com/a/${asset}`;
