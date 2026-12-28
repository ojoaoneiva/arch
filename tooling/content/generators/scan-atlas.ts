/**
 * One texture per plant (M9): its cut-out scans packed into a square atlas, every scan shrunk by
 * the same factor, so each keeps its share of detail.
 *
 * - **Packing on shelves:** the scans, tallest first, are laid left to right in rows; a scan that
 *   does not fit starts a new row under the tallest of the one before. The factor is the largest
 *   (found by halving the interval) at which every scan fits, never above 1.
 * - **Shrinking:** each output pixel is the mean of the source pixels it covers (a box filter),
 *   alpha included; the colour of the transparent pixels is already the leaf's (keyScan bleeds it
 *   out), so averaging does not bring back the sheet's white.
 *
 * Texture space as glTF reads it: u to the right, v down. A rect's v0 is the scan's top.
 */
import type { Pixels } from "../codecs.ts";
import { cropped, type AtlasRect } from "./frond-atlas.ts";

const GAP = 4;

/** The mean RGBA of the source pixels in the box [x0, x1) × [y0, y1). */
const boxMean = (src: Pixels, box: readonly [number, number, number, number]): number[] => {
  const [x0, x1, y0, y1] = box;
  const sum = [0, 0, 0, 0];
  for (let v = y0; v < y1; v += 1)
    for (let u = x0; u < x1; u += 1) {
      const i = (v * src.width + u) * 4;
      sum.splice(0, 4, ...sum.map((t, c) => t + (src.data[i + c] ?? 0)));
    }
  return sum.map((t) => t / Math.max(1, (x1 - x0) * (y1 - y0)));
};

export const shrunk = (src: Pixels, width: number, height: number): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  const [sx, sy] = [src.width / width, src.height / height];
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const [x0, x1] = [
        Math.floor(x * sx),
        Math.max(Math.floor(x * sx) + 1, Math.floor((x + 1) * sx)),
      ];
      const [y0, y1] = [
        Math.floor(y * sy),
        Math.max(Math.floor(y * sy) + 1, Math.floor((y + 1) * sy)),
      ];
      data.set(boxMean(src, [x0, x1, y0, y1]), (y * width + x) * 4);
    }
  return { width, height, data };
};

interface Place {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where each scan goes at factor `k` in a square of `size`, or undefined if one does not fit. */
const shelves = (scans: readonly Pixels[], k: number, size: number): Place[] | undefined => {
  const order = scans
    .map((_, i) => i)
    .sort((a, b) => (scans[b]?.height ?? 0) - (scans[a]?.height ?? 0));
  const places: Place[] = new Array<Place>(scans.length);
  let [x, y, row] = [0, 0, 0];
  for (const i of order) {
    const s = scans[i] as Pixels;
    const [w, h] = [Math.max(1, Math.floor(s.width * k)), Math.max(1, Math.floor(s.height * k))];
    if (w > size) return undefined;
    if (x + w > size) [x, y, row] = [0, y + row + GAP, 0];
    if (y + h > size) return undefined;
    places.splice(i, 1, { x, y, w, h });
    [x, row] = [x + w + GAP, Math.max(row, h)];
  }
  return places;
};

/** The largest factor (at most 1) at which the scans fit, by bisection. */
const factorFor = (scans: readonly Pixels[], size: number): number => {
  if (shelves(scans, 1, size) !== undefined) return 1;
  let [lo, hi] = [0, 1];
  for (let step = 0; step < 24; step += 1) {
    const mid = (lo + hi) / 2;
    if (shelves(scans, mid, size) === undefined) hi = mid;
    else lo = mid;
  }
  return lo;
};

export interface Atlas {
  readonly pixels: Pixels;
  readonly rects: readonly AtlasRect[];
}

/** The cut-out scans (cropped here) packed into a `size` square, a rect for each, in order. */
export const packAtlas = (keyed: readonly Pixels[], size: number): Atlas => {
  const scans = keyed.map((s) => cropped(s, 4));
  const k = factorFor(scans, size);
  const places = shelves(scans, k, size) ?? [];
  const data = new Uint8ClampedArray(size * size * 4);
  const rects = places.map((p, i) => {
    const small = shrunk(scans[i] as Pixels, p.w, p.h);
    for (let row = 0; row < p.h; row += 1)
      data.set(
        small.data.subarray(row * p.w * 4, (row + 1) * p.w * 4),
        ((p.y + row) * size + p.x) * 4,
      );
    return {
      u0: p.x / size,
      u1: (p.x + p.w) / size,
      v0: p.y / size,
      v1: (p.y + p.h) / size,
      aspect: p.w / p.h,
    };
  });
  return { pixels: { width: size, height: size, data }, rects };
};
