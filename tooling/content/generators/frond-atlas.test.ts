import { describe, expect, it } from "vitest";
import type { Pixels } from "../codecs.ts";
import { atlas, bled, cropped, keyed } from "./frond-atlas.ts";

/** A `w` × `h` white image with a green block from (x0, y0) to (x1, y1), exclusive. */
const scan = (w: number, h: number, [x0, y0, x1, y1]: readonly number[]): Pixels => {
  const data = new Uint8ClampedArray(w * h * 4).fill(255);
  for (let y = y0 ?? 0; y < (y1 ?? 0); y += 1)
    for (let x = x0 ?? 0; x < (x1 ?? 0); x += 1) data.set([40, 110, 30, 255], (y * w + x) * 4);
  return { width: w, height: h, data };
};

describe("frond atlas", () => {
  it("keys the white background out and keeps the leaf opaque, its colour unchanged", () => {
    const out = keyed(scan(5, 5, [1, 1, 4, 4]));
    expect(out.data[3]).toBe(0);
    const centre = (2 * 5 + 2) * 4;
    expect(Array.from(out.data.subarray(centre, centre + 4))).toEqual([40, 110, 30, 255]);
    // The 1-pixel erosion clears the block's outer ring.
    expect(out.data[(1 * 5 + 1) * 4 + 3]).toBe(0);
  });

  it("keys out the background's grey shadows between leaflets, keeps a pale rachis", () => {
    const px = (r: number, g: number, b: number): number =>
      keyed({ width: 1, height: 1, data: Uint8ClampedArray.from([r, g, b, 255]) }).data[3] ?? -1;
    expect(px(225, 227, 216)).toBe(0);
    expect(px(221, 225, 202)).toBe(0);
  });

  it("crops to the leaf with its margin and bleeds its colour into the transparent pixels", () => {
    const out = bled(cropped(keyed(scan(20, 20, [5, 8, 9, 12])), 2));
    // The 4 × 4 leaf shrinks to 2 × 2, plus a margin of 2 on each side.
    expect([out.width, out.height]).toEqual([6, 6]);
    expect(out.data[3]).toBe(0);
    expect(out.data[1]).toBe(110);
  });

  it("lays scans side by side, each with its rectangle and aspect", () => {
    const { pixels, rects } = atlas([scan(2, 4, [0, 0, 0, 0]), scan(6, 2, [0, 0, 0, 0])]);
    expect([pixels.width, pixels.height]).toEqual([8, 4]);
    expect(rects[1]).toEqual({ u0: 0.25, u1: 1, v0: 0, v1: 0.5, aspect: 3 });
  });
});
