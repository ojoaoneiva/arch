/**
 * Regions of a scan's mask (M9): connected islands and holes, and colour carried outwards from
 * chosen pixels. Four-neighbour connectivity, breadth-first, no recursion (a leaf scan has a
 * million pixels).
 */
import type { Pixels } from "../codecs.ts";

export interface Region extends Array<number> {
  touchesBorder?: boolean;
}

export const neighbours = (p: number, width: number, height: number): number[] => {
  const [x, y] = [p % width, Math.floor(p / width)];
  const out: number[] = [];
  if (x > 0) out.push(p - 1);
  if (x < width - 1) out.push(p + 1);
  if (y > 0) out.push(p - width);
  if (y < height - 1) out.push(p + width);
  return out;
};

const onBorder = (p: number, width: number, height: number): boolean => {
  const [x, y] = [p % width, Math.floor(p / width)];
  return x === 0 || y === 0 || x === width - 1 || y === height - 1;
};

/** One region of equal mask values, grown from `start`. */
// The visited mask is shared scratch between the calls of one `components` pass.
/* eslint-disable no-param-reassign */
const grow = (mask: Uint8Array, width: number, start: number, seen: Uint8Array): Region => {
  const height = mask.length / width;
  const value = mask[start];
  const region: Region = [start];
  seen[start] = 1;
  for (let q = 0; q < region.length; q += 1) {
    const p = region[q] ?? 0;
    if (onBorder(p, width, height)) region.touchesBorder = true;
    for (const n of neighbours(p, width, height))
      if (seen[n] === 0 && mask[n] === value) {
        seen[n] = 1;
        region.push(n);
      }
  }
  return region;
};
/* eslint-enable no-param-reassign */

/** Every connected region of the pixels whose mask equals `value`. */
export const components = (mask: Uint8Array, width: number, value: number): Region[] => {
  const seen = new Uint8Array(mask.length);
  const out: Region[] = [];
  for (let p = 0; p < mask.length; p += 1)
    if (seen[p] === 0 && mask[p] === value) out.push(grow(mask, width, p, seen));
  return out;
};

/**
 * Every pixel outside `seeds` takes the colour (not the alpha) of the seed pixel the
 * breadth-first spread reaches it from, which is one of the nearest. No seed: unchanged.
 */
export const bleedFrom = (src: Pixels, seeds: Uint8Array): Pixels => {
  const { width, height } = src;
  const data = Uint8ClampedArray.from(src.data);
  const from = new Int32Array(width * height).fill(-1);
  const queue: number[] = [];
  seeds.forEach((s, p) => {
    if (s === 1) {
      from[p] = p;
      queue.push(p);
    }
  });
  for (let q = 0; q < queue.length; q += 1) {
    const p = queue[q] ?? 0;
    for (const n of neighbours(p, width, height)) {
      if ((from[n] ?? 0) >= 0) continue;
      const source = from[p] ?? p;
      from[n] = source;
      data.set(src.data.subarray(source * 4, source * 4 + 3), n * 4);
      queue.push(n);
    }
  }
  return { width, height, data };
};
