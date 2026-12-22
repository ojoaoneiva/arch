/**
 * Width and height of a PNG or JPEG read from its header, before anything decodes it (M1.7).
 * A small file can declare a huge picture (a decompression bomb), so the size is checked first
 * against IMAGE_LIMITS; only then may the sandboxed renderer decode it (SEC-21, SEC-23).
 */
export const IMAGE_LIMITS = {
  /** Longest side accepted, in pixels. */
  side: 20_000,
  /** Pixels in all (100 megapixels ≈ 400 MB decoded). */
  pixels: 100_000_000,
} as const;

export interface ImageSize {
  readonly width: number;
  readonly height: number;
}

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const u16 = (b: Uint8Array, at: number): number => ((b[at] ?? 0) << 8) | (b[at + 1] ?? 0);
const u32 = (b: Uint8Array, at: number): number => u16(b, at) * 65536 + u16(b, at + 2);

const pngSize = (b: Uint8Array): ImageSize | undefined => {
  if (!PNG.every((byte, i) => b[i] === byte)) return undefined;
  // The first chunk must be IHDR: length (4), "IHDR" (4), width (4), height (4).
  const ihdr = b[12] === 0x49 && b[13] === 0x48 && b[14] === 0x44 && b[15] === 0x52;
  return ihdr ? { width: u32(b, 16), height: u32(b, 20) } : undefined;
};

/** Start-of-frame markers: C0–CF except C4 (Huffman), C8 (reserved) and CC (arithmetic). */
const isFrame = (marker: number): boolean =>
  marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;

const jpegSize = (b: Uint8Array): ImageSize | undefined => {
  if (b[0] !== 0xff || b[1] !== 0xd8) return undefined;
  let at = 2;
  // Walks the marker segments (each: FF, marker, 2-byte length) up to the frame header.
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) return undefined;
    const marker = b[at + 1] ?? 0;
    if (isFrame(marker)) return { height: u16(b, at + 5), width: u16(b, at + 7) };
    const length = u16(b, at + 2);
    if (length < 2) return undefined;
    at += 2 + length;
  }
  return undefined;
};

/** The image's size when it is a PNG or JPEG within IMAGE_LIMITS; undefined otherwise. */
export const imageSize = (bytes: Uint8Array): ImageSize | undefined => {
  const size = pngSize(bytes) ?? jpegSize(bytes);
  if (size === undefined || size.width === 0 || size.height === 0) return undefined;
  const { width, height } = size;
  const within =
    width <= IMAGE_LIMITS.side &&
    height <= IMAGE_LIMITS.side &&
    width * height <= IMAGE_LIMITS.pixels;
  return within ? size : undefined;
};
