import { describe, expect, it } from "vitest";
import type { Pixels } from "../codecs.ts";
import { bled, cropped } from "./frond-atlas.ts";
import { packAtlas } from "./scan-atlas.ts";
import { keyScan } from "./scan-key.ts";

type Box = readonly [number, number, number, number];

/** A `w` × `h` white sheet with green blocks (x0, y0, x1, y1, exclusive) painted on it. */
const scan = (w: number, h: number, blocks: readonly Box[], fill = [40, 110, 30]): Pixels => {
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const [x0, y0, x1, y1] of blocks)
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) data.set([...fill, 255], (y * w + x) * 4);
  return { width: w, height: h, data };
};

const alphaAt = (p: Pixels, x: number, y: number): number =>
  p.data[(y * p.width + x) * 4 + 3] ?? -1;

describe("scan keying", () => {
  it("keys the white sheet out and keeps the leaf opaque, its colour unchanged", () => {
    const out = keyScan(scan(40, 40, [[10, 10, 30, 30]]));
    expect(alphaAt(out, 0, 0)).toBe(0);
    expect(alphaAt(out, 20, 20)).toBe(255);
    const centre = (20 * 40 + 20) * 4;
    expect(Array.from(out.data.subarray(centre, centre + 3))).toEqual([40, 110, 30]);
    // The 1-pixel erosion clears the block's outer ring: no pale halo.
    expect(alphaAt(out, 10, 20)).toBe(0);
  });

  it("gives transparent pixels the leaf colour, never the white of the sheet", () => {
    const out = keyScan(scan(40, 40, [[10, 10, 30, 30]]));
    const edge = (20 * 40 + 9) * 4;
    expect(out.data[edge + 3]).toBe(0);
    expect(out.data[edge + 1]).toBeLessThan(200);
  });

  it("keys a soft grey shadow of the sheet out", () => {
    const sheet = scan(40, 40, [[10, 10, 30, 30]], [215, 215, 215]);
    expect(alphaAt(keyScan(sheet), 20, 20)).toBe(0);
  });

  it("removes specks and fills a solid leaf's holes", () => {
    const src = scan(60, 60, [
      [10, 10, 50, 50],
      [55, 2, 56, 3],
    ]);
    // A hole in the leaf, the sheet showing through.
    for (let y = 25; y < 35; y += 1)
      for (let x = 25; x < 35; x += 1) src.data.set([255, 255, 255, 255], (y * 60 + x) * 4);
    const out = keyScan(src, true);
    expect(alphaAt(out, 55, 2)).toBe(0);
    expect(alphaAt(out, 30, 30)).toBe(255);
  });
});

describe("scan atlas", () => {
  it("crops to the leaf with its margin and bleeds its colour outwards", () => {
    const out = bled(cropped(keyScan(scan(40, 40, [[10, 16, 18, 24]])), 2));
    // The 8 × 8 leaf shrinks to 6 × 6, plus a margin of 2 on each side.
    expect([out.width, out.height]).toEqual([10, 10]);
    expect(out.data[3]).toBe(0);
    expect(out.data[1]).toBe(110);
  });

  it("packs every scan into the atlas, rectangles inside it and apart", () => {
    const keyed = [scan(200, 400, [[0, 0, 200, 400]]), scan(300, 100, [[0, 0, 300, 100]])];
    const { pixels, rects } = packAtlas(keyed, 256);
    expect([pixels.width, pixels.height]).toEqual([256, 256]);
    expect(rects).toHaveLength(2);
    expect(rects.every((r) => r.u0 >= 0 && r.u1 <= 1 && r.v0 >= 0 && r.v1 <= 1)).toBe(true);
    const [a, b] = rects;
    if (a === undefined || b === undefined) throw new Error("rects");
    const apart = a.u1 <= b.u0 || a.v1 <= b.v0 || b.u1 <= a.u0 || b.v1 <= a.v0;
    expect(apart).toBe(true);
    expect(rects[0]?.aspect).toBeCloseTo(0.5, 1);
  });
});
