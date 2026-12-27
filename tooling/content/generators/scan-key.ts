/**
 * Cutting a leaf scan out of its white background (M9): the alpha of each pixel, with no pale
 * fringe and no specks of the background left.
 *
 * - **Background:** the median colour of the image's border (the scans are a near-white sheet).
 * - **Shading:** a shadow on the sheet is the background colour, only darker. A pixel's shading
 *   `k` is its brightness over the background's, and its colour difference is what remains once
 *   the background colour times `k` is taken out. A shadow has almost none; a leaf, even a grey
 *   or silvery one, has some, or is darker than any shadow.
 * - **Deepest shadow:** found by flooding from the border over pixels that look like the sheet
 *   (little colour difference, not dark): the darkest of them, a little lower and at most 0.7, is
 *   the floor below which a pixel is object, whatever its colour. The cap keeps out the grey of
 *   the shadowed gaps between leaflets, which the flood does not reach.
 * - **Alpha:** the larger of the colour and the darkness signals, ramped.
 * - **Clean up:** islands smaller than 0.04 % of the image are dropped (JPEG noise, dust); a
 *   hole inside a leaf is filled when it is under 64 pixels (a glossy highlight), about as bright
 *   as the leaf itself, or always in a single leaf's scan (the felt of a silvery leaf); then the
 *   alpha shrinks by a pixel.
 * - **No fringe:** every pixel not fully opaque takes the colour of the nearest opaque one, so
 *   an edge never carries the white of the sheet, and neither do the smaller copies the GPU
 *   filters (mipmaps).
 */
import type { Pixels } from "../codecs.ts";
import { bleedFrom, components, type Region, neighbours } from "./scan-regions.ts";

type Rgb = readonly [number, number, number];

const lum = (r: number, g: number, b: number): number => 0.3 * r + 0.59 * g + 0.11 * b;

/** The median of each channel over the border pixels. */
const borderColour = (src: Pixels): Rgb => {
  const [rs, gs, bs]: [number[], number[], number[]] = [[], [], []];
  const take = (x: number, y: number): void => {
    const i = (y * src.width + x) * 4;
    rs.push(src.data[i] ?? 255);
    gs.push(src.data[i + 1] ?? 255);
    bs.push(src.data[i + 2] ?? 255);
  };
  for (let x = 0; x < src.width; x += 2) {
    take(x, 0);
    take(x, src.height - 1);
  }
  for (let y = 0; y < src.height; y += 2) {
    take(0, y);
    take(src.width - 1, y);
  }
  const median = (v: number[]): number => v.sort((a, b) => a - b)[v.length >> 1] ?? 255;
  return [median(rs), median(gs), median(bs)];
};

/** Each pixel's shading (k) and colour difference from the shaded background. */
const signals = (src: Pixels, bg: Rgb): { k: Float32Array; diff: Float32Array } => {
  const n = src.width * src.height;
  const [k, diff] = [new Float32Array(n), new Float32Array(n)];
  const bgLum = Math.max(1, lum(...bg));
  for (let p = 0; p < n; p += 1) {
    const [r, g, b] = [src.data[p * 4] ?? 0, src.data[p * 4 + 1] ?? 0, src.data[p * 4 + 2] ?? 0];
    const shade = lum(r, g, b) / bgLum;
    k[p] = shade;
    diff[p] = Math.max(
      Math.abs(r - bg[0] * shade),
      Math.abs(g - bg[1] * shade),
      Math.abs(b - bg[2] * shade),
    );
  }
  return { k, diff };
};

const SHEET_DIFF = 12;

/** The darkest shading among the sheet pixels reached from the border, a little lower. */
const shadowFloor = (src: Pixels, k: Float32Array, diff: Float32Array): number => {
  const { width, height } = src;
  const seen = new Uint8Array(width * height);
  const queue: number[] = [];
  const visit = (p: number): void => {
    if (seen[p] === 1 || (diff[p] ?? 99) > SHEET_DIFF || (k[p] ?? 0) < 0.6) return;
    seen[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < width; x += 1) [x, (height - 1) * width + x].forEach(visit);
  for (let y = 0; y < height; y += 1) [y * width, y * width + width - 1].forEach(visit);
  const shades: number[] = [];
  for (let q = 0; q < queue.length; q += 1) {
    const p = queue[q] ?? 0;
    shades.push(k[p] ?? 1);
    neighbours(p, width, height).forEach(visit);
  }
  shades.sort((a, b) => a - b);
  const darkest = shades[Math.floor(shades.length * 0.002)] ?? 0.85;
  return Math.min(0.7, Math.max(0.55, darkest - 0.04));
};

const ramp = (x: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (x - from) / (to - from)));

/** Alpha 0..1 of each pixel (colour unlike the sheet, or darker than any shadow), and k. */
const alphaOf = (src: Pixels): { alpha: Float32Array; k: Float32Array } => {
  const { k, diff } = signals(src, borderColour(src));
  const floor = shadowFloor(src, k, diff);
  const alpha = k.map((shade, p) =>
    Math.max(ramp(diff[p] ?? 0, SHEET_DIFF, SHEET_DIFF + 16), ramp(floor - shade, 0, 0.1)),
  );
  return { alpha, k };
};

/** The median shading of the opaque pixels: how bright the leaf itself is. */
const leafShade = (alpha: Float32Array, k: Float32Array): number => {
  const shades: number[] = [];
  for (let p = 0; p < alpha.length; p += 7) if ((alpha[p] ?? 0) >= 0.98) shades.push(k[p] ?? 0);
  shades.sort((x, y) => x - y);
  return shades[shades.length >> 1] ?? 0.5;
};

/**
 * A hole inside a leaf is leaf when it is small (a glossy highlight), or when it is darker than
 * the sheet and about as bright as the leaf itself (the felt of a silvery leaf, pale bark): a
 * gap between leaflets shows the sheet, far brighter than the leaflets.
 */
const isLeafHole = (hole: Region, k: Float32Array, leaf: number, solid: boolean): boolean => {
  if (hole.touchesBorder === true) return false;
  if (solid || hole.length < 64) return true;
  const mean = hole.reduce((sum, p) => sum + (k[p] ?? 1), 0) / hole.length;
  return mean < 0.9 && mean < leaf * 1.35;
};

/** Drops small islands and fills leaf holes (marked in `filled`), at half opacity. */
const cleaned = (
  { alpha, k }: { alpha: Float32Array; k: Float32Array },
  width: number,
  solid: boolean,
): { alpha: Float32Array; filled: Uint8Array } => {
  const out = Float32Array.from(alpha);
  const filled = new Uint8Array(alpha.length);
  const opaque = Uint8Array.from(alpha, (a) => (a >= 0.5 ? 1 : 0));
  const leaf = leafShade(alpha, k);
  const minIsland = Math.max(24, alpha.length * 0.0004);
  for (const island of components(opaque, width, 1))
    if (island.length < minIsland) for (const p of island) out[p] = 0;
  const holes = components(opaque, width, 0).filter((h) => isLeafHole(h, k, leaf, solid));
  for (const p of holes.flat()) {
    out[p] = 1;
    filled[p] = 1;
  }
  return { alpha: out, filled };
};

/** The alpha shrunk by one pixel: each takes the least of itself and its four neighbours. */
const eroded = (alpha: Float32Array, width: number): Float32Array => {
  const height = alpha.length / width;
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= width || y >= height ? 0 : (alpha[y * width + x] ?? 0);
  return alpha.map((a, p) => {
    const [x, y] = [p % width, Math.floor(p / width)];
    return Math.min(a, at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1));
  });
};

/**
 * The scan cut out: alpha in A, and colour only from fully opaque leaf pixels. `solid`: a single
 * leaf, blade or stick, whose every enclosed hole is leaf (a compound leaf's may be gaps).
 */
export const keyScan = (src: Pixels, solid = false): Pixels => {
  const { alpha: full, filled } = cleaned(alphaOf(src), src.width, solid);
  const alpha = eroded(full, src.width);
  const data = Uint8ClampedArray.from(src.data);
  alpha.forEach((a, p) => {
    data[p * 4 + 3] = Math.round(a * 255);
  });
  // A filled hole is leaf by now, but its colour is still the sheet's: it takes its neighbours'.
  const opaque = Uint8Array.from(alpha, (a, p) => (a >= 0.98 && filled[p] === 0 ? 1 : 0));
  return bleedFrom({ width: src.width, height: src.height, data }, opaque);
};
