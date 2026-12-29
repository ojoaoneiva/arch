/// <reference lib="dom" />
/**
 * Pictures decoded away from the page's main thread (M8). `createImageBitmap` given the file's
 * bytes (a `Blob`) unpacks them on a background thread and hands the GPU a picture ready to
 * copy. An image element given to the GPU is decoded at the moment of the copy instead, on the
 * main thread: a garden with a hundred tree, lamp and table textures held the page for most of
 * a minute that way.
 *
 * - The bytes: the catalog's maps are read from the app (the content policy allows the page's
 *   own address), a project's own pictures come as `data:` addresses read here, and the
 *   textures inside a glTF binary are taken straight from the file's buffer (`glbBitmaps`),
 *   as the content policy lets the page fetch neither `data:` nor `blob:` addresses.
 * - Orientation: the glTF reader wants the picture as stored (it sets `flipY` off); the
 *   catalog's maps are flipped here, as image elements were by `flipY`, so both GPU back ends
 *   (WebGPU and the WebGL 2 fallback, which ignores `flipY` for bitmaps) read them alike.
 */
import { Texture } from "three";
import type { GLTFParser } from "three/addons/loaders/GLTFLoader.js";

const decode = (blob: Blob, flip: boolean): Promise<ImageBitmap> =>
  createImageBitmap(blob, {
    imageOrientation: flip ? "flipY" : "from-image",
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });

const DATA = /^data:([^;,]*)(;base64)?,/;

/** The bytes of a `data:` address, or of a file of the app. */
const blobOf = async (url: string): Promise<Blob> => {
  const data = DATA.exec(url);
  if (data === null) return (await fetch(url)).blob();
  const text = url.slice(data[0].length);
  const binary = data[2] === undefined ? decodeURIComponent(text) : atob(text);
  return new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))], { type: data[1] ?? "" });
};

/** A texture whose picture arrives decoded and flipped; `loaded` settles either way. */
export const bitmapTexture = (url: string): { texture: Texture; loaded: Promise<void> } => {
  const texture = new Texture();
  texture.flipY = false;
  const loaded = blobOf(url)
    .then((blob) => decode(blob, true))
    .then(
      (bitmap) => {
        texture.image = bitmap;
        texture.needsUpdate = true;
      },
      () => undefined,
    );
  return { texture, loaded };
};

interface ImageDef {
  readonly bufferView?: number;
  readonly mimeType?: string;
}

/**
 * A glTF reader plugin: every picture stored in the file's buffer becomes a bitmap decoded in
 * the background. It takes the place of the reader's own step that turns a picture into a
 * texture (the one every texture extension, WebP included, goes through), so the reader's
 * samplers, colour spaces and caches stay as they are.
 */
export const glbBitmaps = (parser: GLTFParser): { name: string } => {
  const own = parser.loadImageSource.bind(parser);
  const images = (parser.json as { images?: readonly ImageDef[] }).images ?? [];
  const made = new Map<number, Promise<Texture>>();
  const fromBuffer = async (def: ImageDef & { bufferView: number }): Promise<Texture> => {
    const view = (await parser.getDependency("bufferView", def.bufferView)) as ArrayBuffer;
    const texture = new Texture(
      await decode(new Blob([view], { type: def.mimeType ?? "" }), false),
    );
    texture.userData = { mimeType: def.mimeType };
    texture.needsUpdate = true;
    return texture;
  };
  const loadImageSource: GLTFParser["loadImageSource"] = (index, loader) => {
    const def = images[index];
    if (def?.bufferView === undefined) return own(index, loader);
    const found = made.get(index);
    if (found !== undefined) return found.then((texture) => texture.clone());
    const loading = fromBuffer({ ...def, bufferView: def.bufferView });
    made.set(index, loading);
    return loading;
  };
  Object.assign(parser, { loadImageSource });
  return { name: "grafita_bitmaps" };
};

/** Lets a texture's decoded picture go with it. */
export const closeImage = (texture: Texture): void => {
  const image: unknown = texture.image;
  if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) image.close();
};
