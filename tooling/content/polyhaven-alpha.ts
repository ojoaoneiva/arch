/**
 * A Poly Haven plant's alpha maps (M9), by the material they cut: the glTF leaves them out,
 * so "Alpha" belongs to the material named like the asset and "leaves_alpha" to
 * "<asset>_leaves". Each file is checked against its MD5, as every fetched file is.
 */
import type { Material } from "@gltf-transform/core";
import { decodeImage, type Pixels } from "./codecs.ts";
import { fetchFile } from "./fetch.ts";
import { polyhavenFiles } from "./sources-api.ts";

export const polyhavenAlphas = async (
  asset: string,
  resolution: "1k" | "4k",
): Promise<Map<string, Uint8Array>> => {
  const out = new Map<string, Uint8Array>();
  const files = await polyhavenFiles(asset);
  for (const [key, byResolution] of Object.entries(files)) {
    const png = /alpha$/i.test(key) ? byResolution?.[resolution]?.["png"] : undefined;
    if (png === undefined) continue;
    const part = key.toLowerCase() === "alpha" ? "" : `_${key.replace(/_alpha$/i, "")}`;
    const file = `polyhaven/${asset}/alpha/${key}_${resolution}.png`;
    out.set(`${asset}${part}`, await fetchFile(png.url, file, png.md5));
  }
  return out;
};

/** The material's colour map with its own alpha map (when it has one) in the alpha channel. */
export const withAlpha = async (
  material: Material,
  alphas: ReadonlyMap<string, Uint8Array>,
): Promise<Pixels | undefined> => {
  const image = material.getBaseColorTexture()?.getImage();
  if (image === null || image === undefined) return undefined;
  const colour = await decodeImage(image);
  const own = alphas.get(material.getName());
  if (own === undefined) return colour;
  const alpha = await decodeImage(own);
  const data = Uint8ClampedArray.from(colour.data);
  for (let i = 0; i < colour.width * colour.height; i += 1) {
    const [x, y] = [i % colour.width, Math.floor(i / colour.width)];
    const at =
      Math.floor((y * alpha.height) / colour.height) * alpha.width +
      Math.floor((x * alpha.width) / colour.width);
    data[i * 4 + 3] = alpha.data[at * 4] ?? 255;
  }
  return { width: colour.width, height: colour.height, data };
};
