import { describe, expect, it } from "vitest";
import { IMAGE_LIMITS, imageSize } from "./image-size.ts";

const be32 = (n: number): number[] => [
  (n >>> 24) & 255,
  (n >>> 16) & 255,
  (n >>> 8) & 255,
  n & 255,
];

const png = (width: number, height: number): Uint8Array =>
  Uint8Array.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...be32(13),
    0x49,
    0x48,
    0x44,
    0x52,
    ...be32(width),
    ...be32(height),
    8,
    6,
    0,
    0,
    0,
  ]);

/** SOI, an APP0 segment, then a baseline frame header (SOF0). */
const jpeg = (width: number, height: number): Uint8Array =>
  Uint8Array.from([
    0xff,
    0xd8,
    0xff,
    0xe0,
    0x00,
    0x04,
    0x00,
    0x00,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    3,
    0,
    0,
  ]);

describe("imageSize", () => {
  it("reads PNG and JPEG headers", () => {
    expect(imageSize(png(640, 480))).toEqual({ width: 640, height: 480 });
    expect(imageSize(jpeg(1024, 768))).toEqual({ width: 1024, height: 768 });
  });

  it("refuses pictures over the limits, empty ones and other files", () => {
    expect(imageSize(png(IMAGE_LIMITS.side + 1, 10))).toBeUndefined();
    expect(imageSize(png(15_000, 15_000))).toBeUndefined();
    expect(imageSize(png(0, 10))).toBeUndefined();
    expect(imageSize(Uint8Array.from([1, 2, 3]))).toBeUndefined();
    const broken = png(10, 10);
    broken[12] = 0;
    expect(imageSize(broken)).toBeUndefined();
    expect(
      imageSize(Uint8Array.from([0xff, 0xd8, 0x00, 0x00, 0, 0, 0, 0, 0, 0, 0, 0])),
    ).toBeUndefined();
    expect(
      imageSize(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 1, 0, 0, 0, 0, 0, 0])),
    ).toBeUndefined();
  });
});
