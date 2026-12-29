/**
 * Image codecs of the content pipeline (M8, ADR-062): JPEG and PNG in, WebP out, all in
 * WebAssembly (jSquash: MozJPEG, libpng, libwebp). No native binaries and nothing LGPL: the
 * licence gate refuses sharp, whose libvips is LGPL. Runs in Node only, never in the app.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import decodeJpegWasm, { init as initJpeg } from "@jsquash/jpeg/decode.js";
import decodePngWasm, { init as initPng } from "@jsquash/png/decode.js";
import encodeWebpWasm, { init as initWebpEncode } from "@jsquash/webp/encode.js";
import decodeWebpWasm, { init as initWebpDecode } from "@jsquash/webp/decode.js";

/** The pixels of an image: RGBA, 8 bits per channel, rows from the top. */
export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** jSquash builds and takes `ImageData`, which Node lacks: the smallest stand-in. */
class NodeImageData implements Pixels {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
  readonly colorSpace = "srgb";
  constructor(data: Uint8ClampedArray | number, width: number, height?: number) {
    if (typeof data === "number") {
      this.width = data;
      this.height = width;
      this.data = new Uint8ClampedArray(data * width * 4);
    } else {
      this.data = data;
      this.width = width;
      this.height = height ?? data.length / 4 / width;
    }
  }
}

const modules = "node_modules/@jsquash";
const wasm = (path: string): WebAssembly.Module =>
  new WebAssembly.Module(readFileSync(join(process.cwd(), modules, path)));

let ready: Promise<void> | undefined;

/** Loads the WebAssembly codecs once (from node_modules, never from the network). */
export const initCodecs = (): Promise<void> => {
  if (ready !== undefined) return ready;
  Object.assign(globalThis, { ImageData: NodeImageData });
  ready = Promise.all([
    initJpeg(wasm("jpeg/codec/dec/mozjpeg_dec.wasm")),
    initPng(wasm("png/codec/pkg/squoosh_png_bg.wasm")),
    initWebpEncode(wasm("webp/codec/enc/webp_enc_simd.wasm")),
    initWebpDecode(wasm("webp/codec/dec/webp_dec.wasm")),
  ]).then(() => undefined);
  return ready;
};

const isPng = (bytes: Uint8Array): boolean => bytes[0] === 0x89 && bytes[1] === 0x50;
const isWebp = (bytes: Uint8Array): boolean =>
  bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;

const buffer = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

/** Decodes a JPEG, PNG or WebP file. */
export const decodeImage = async (bytes: Uint8Array): Promise<Pixels> => {
  await initCodecs();
  if (isPng(bytes)) return decodePngWasm(buffer(bytes));
  if (isWebp(bytes)) return decodeWebpWasm(buffer(bytes));
  return decodeJpegWasm(buffer(bytes));
};

export interface WebpOptions {
  /** 0 to 100. */
  readonly quality: number;
  /** Keep the alpha channel (leaves cut out of a card). */
  readonly alpha?: boolean;
}

/** Encodes pixels as WebP (lossy; the alpha channel only when asked). */
export const encodeWebp = async (pixels: Pixels, options: WebpOptions): Promise<Uint8Array> => {
  await initCodecs();
  const image = new NodeImageData(pixels.data, pixels.width, pixels.height);
  const out = await encodeWebpWasm(image as unknown as ImageData, {
    quality: options.quality,
    method: 5,
    alpha_quality: options.alpha === true ? 90 : 0,
    exact: 0,
  });
  return new Uint8Array(out);
};

/** Halves an image (2 × 2 box filter); odd edges keep their last row or column. */
const halve = (src: Pixels): Pixels => {
  const width = Math.max(1, src.width >> 1);
  const height = Math.max(1, src.height >> 1);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const [y0, y1] = [Math.min(src.height - 1, 2 * y), Math.min(src.height - 1, 2 * y + 1)];
    for (let x = 0; x < width; x += 1) {
      const [x0, x1] = [Math.min(src.width - 1, 2 * x), Math.min(src.width - 1, 2 * x + 1)];
      for (let c = 0; c < 4; c += 1) {
        const at = (px: number, py: number): number => src.data[(py * src.width + px) * 4 + c] ?? 0;
        data[(y * width + x) * 4 + c] = (at(x0, y0) + at(x1, y0) + at(x0, y1) + at(x1, y1)) / 4;
      }
    }
  }
  return { width, height, data };
};

/** Shrinks an image by halving until its longer side is at most `max` pixels. */
export const fitWithin = (pixels: Pixels, max: number): Pixels => {
  let out = pixels;
  while (Math.max(out.width, out.height) > max) out = halve(out);
  return out;
};
