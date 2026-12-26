/**
 * Textures of the card palms (M9): leaf scans on a white background become one atlas.
 *
 * - Keying: a pixel's alpha is how much of it is leaf: it has colour (the background and its
 *   soft shadows are grey) or it is dark. The edge pixels are then "unmixed": the white that
 *   bled into them is taken out; then the alpha shrinks by one pixel, so no pale halo.
 * - Bleeding: transparent pixels take the colour of the nearest leaf pixels, so the smaller
 *   copies the GPU filters (mipmaps) do not turn the edges white.
 * - The atlas lays the cropped scans side by side; each gets a rectangle in texture space.
 * - A bark scan gets a normal map from its brightness (darker = deeper), wrapping at the edges
 *   because the scan tiles.
 *
 * Texture space as glTF reads it: u to the right, v down (0 at the top row).
 */
import type { Pixels } from "../codecs.ts";

/** A scan's place in the atlas: u0..u1 across, v0 (top, the frond's tip) to v1 (base). */
export interface AtlasRect {
  readonly u0: number;
  readonly u1: number;
  readonly v0: number;
  readonly v1: number;
  /** Width over height of the cropped scan. */
  readonly aspect: number;
}

const BLEED_PASSES = 24;
/** The scans' background: near white, and its soft shadows between leaflets, near neutral. */
const BACKGROUND = 250;

/**
 * How much of a pixel is leaf, 0 to 1: either it has colour (green, yellow, brown: the
 * background and its shadows are grey) or it is dark (a deep green, a dark petiole).
 */
const leafiness = (r: number, g: number, b: number): number => {
  const low = Math.min(r, g, b);
  const chroma = Math.max(r, g, b) - low;
  return Math.min(1, Math.max(0, (chroma - 22) / 24, (185 - low) / 45));
};

/** Alpha from `leafiness`, with the background colour taken out of the edge pixels. */
export const keyed = (src: Pixels): Pixels => {
  const data = new Uint8ClampedArray(src.data.length);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [src.data[i] ?? 255, src.data[i + 1] ?? 255, src.data[i + 2] ?? 255];
    const a = leafiness(r, g, b);
    const unmix = (c: number): number => (a > 0 ? (c - (1 - a) * BACKGROUND) / a : 0);
    data.set([unmix(r), unmix(g), unmix(b), a * 255], i);
  }
  return eroded({ width: src.width, height: src.height, data });
};

/** Each pixel's alpha becomes the least of it and its four neighbours: a 1-pixel shrink. */
const eroded = (src: Pixels): Pixels => {
  const data = Uint8ClampedArray.from(src.data);
  const alpha = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= src.width || y >= src.height
      ? 0
      : (src.data[(y * src.width + x) * 4 + 3] ?? 0);
  for (let y = 0; y < src.height; y += 1)
    for (let x = 0; x < src.width; x += 1)
      data[(y * src.width + x) * 4 + 3] = Math.min(
        alpha(x, y),
        alpha(x + 1, y),
        alpha(x - 1, y),
        alpha(x, y + 1),
        alpha(x, y - 1),
      );
  return { width: src.width, height: src.height, data };
};

/** The smallest rectangle holding every pixel at least half opaque, plus a margin. */
const boundsOf = (src: Pixels, margin: number): [number, number, number, number] => {
  let [x0, y0, x1, y1] = [src.width, src.height, 0, 0];
  for (let y = 0; y < src.height; y += 1)
    for (let x = 0; x < src.width; x += 1)
      if ((src.data[(y * src.width + x) * 4 + 3] ?? 0) >= 128)
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  return [
    Math.max(0, x0 - margin),
    Math.max(0, y0 - margin),
    Math.min(src.width, x1 + margin + 1),
    Math.min(src.height, y1 + margin + 1),
  ];
};

export const cropped = (src: Pixels, margin = 6): Pixels => {
  const [x0, y0, x1, y1] = boundsOf(src, margin);
  const [width, height] = [x1 - x0, y1 - y0];
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1)
    data.set(
      src.data.subarray(((y + y0) * src.width + x0) * 4, ((y + y0) * src.width + x1) * 4),
      y * width * 4,
    );
  return { width, height, data };
};

/** The pixel index at (x, y) when it is inside the image and filled, else -1. */
const filledAt = (src: Pixels, filled: Uint8Array, x: number, y: number): number => {
  if (x < 0 || y < 0 || x >= src.width || y >= src.height) return -1;
  const n = y * src.width + x;
  return filled[n] === 1 ? n : -1;
};

const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** The mean colour of the filled neighbours of pixel (x, y), or undefined when none is. */
const neighbourColour = (
  src: Pixels,
  filled: Uint8Array,
  [x, y]: readonly [number, number],
): [number, number, number] | undefined => {
  const found = SIDES.map(([dx, dy]) => filledAt(src, filled, x + dx, y + dy)).filter(
    (n) => n >= 0,
  );
  if (found.length === 0) return undefined;
  const mean = (c: number): number =>
    found.reduce((sum, n) => sum + (src.data[n * 4 + c] ?? 0), 0) / found.length;
  return [mean(0), mean(1), mean(2)];
};

/** Spreads the leaf colours into the transparent pixels, `BLEED_PASSES` pixels out. */
export const bled = (src: Pixels): Pixels => {
  const data = Uint8ClampedArray.from(src.data);
  const out: Pixels = { width: src.width, height: src.height, data };
  const filled = new Uint8Array(src.width * src.height);
  for (let p = 0; p < filled.length; p += 1) filled[p] = (data[p * 4 + 3] ?? 0) >= 128 ? 1 : 0;
  for (let pass = 0; pass < BLEED_PASSES; pass += 1) {
    const grown: number[] = [];
    for (let p = 0; p < filled.length; p += 1) {
      if (filled[p] === 1) continue;
      const colour = neighbourColour(out, filled, [p % src.width, Math.floor(p / src.width)]);
      if (colour === undefined) continue;
      data.set(colour, p * 4);
      grown.push(p);
    }
    for (const p of grown) filled[p] = 1;
  }
  return out;
};

/** A frond turning yellow: more so towards the tip (the top rows) and the leaflet ends. */
export const yellowed = (src: Pixels, amount: number): Pixels => {
  const data = Uint8ClampedArray.from(src.data);
  for (let y = 0; y < src.height; y += 1) {
    const k = amount * (0.55 + 0.45 * (1 - y / src.height));
    for (let x = 0; x < src.width; x += 1) {
      const i = (y * src.width + x) * 4;
      const [r, g, b] = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
      data[i] = r + (Math.min(255, g * 1.25 + 20) - r) * k;
      data[i + 1] = g + (g * 1.08 - g) * k;
      data[i + 2] = b * (1 - 0.55 * k);
    }
  }
  return { width: src.width, height: src.height, data };
};

/** The scans side by side (top-aligned), each with its rectangle. */
export const atlas = (scans: readonly Pixels[]): { pixels: Pixels; rects: AtlasRect[] } => {
  const width = scans.reduce((w, s) => w + s.width, 0);
  const height = Math.max(...scans.map((s) => s.height));
  const data = new Uint8ClampedArray(width * height * 4);
  const rects: AtlasRect[] = [];
  let x0 = 0;
  for (const s of scans) {
    for (let y = 0; y < s.height; y += 1)
      data.set(s.data.subarray(y * s.width * 4, (y + 1) * s.width * 4), (y * width + x0) * 4);
    rects.push({
      u0: x0 / width,
      u1: (x0 + s.width) / width,
      v0: 0,
      v1: s.height / height,
      aspect: s.width / s.height,
    });
    x0 += s.width;
  }
  return { pixels: { width, height, data }, rects };
};

/** A tangent-space normal map from a tiling scan's brightness. */
export const normalsOf = (src: Pixels, strength: number): Pixels => {
  const { width, height } = src;
  const lum = (x: number, y: number): number => {
    const i = ((((y % height) + height) % height) * width + (((x % width) + width) % width)) * 4;
    return (
      (0.3 * (src.data[i] ?? 0) + 0.59 * (src.data[i + 1] ?? 0) + 0.11 * (src.data[i + 2] ?? 0)) /
      255
    );
  };
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * strength;
      const dy = (lum(x, y + 1) - lum(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      data.set(
        [(-dx / l) * 127.5 + 127.5, (dy / l) * 127.5 + 127.5, (1 / l) * 127.5 + 127.5, 255],
        (y * width + x) * 4,
      );
    }
  return { width, height, data };
};
