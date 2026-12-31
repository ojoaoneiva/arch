import { applyAffine, vec2, type AssetId, type ElementId } from "@grafita/core";
import type { ImagePlacement } from "@grafita/views";
import { describe, expect, it, vi } from "vitest";
import { worldToScreen, type Viewport } from "../viewport/viewport.ts";
import {
  drawImages,
  drawPapers,
  drawPictures,
  pixelToScreen,
  type Bitmap,
  type ImageContext,
} from "./image-layer.ts";

const view: Viewport = { center: vec2(500, 250), mmPerPixel: 2, width: 800, height: 600 };
const asset = "00000000-0000-4000-8000-0000000000aa" as AssetId;
/** A 2000 × 1000 mm image at (100, 50), turned a quarter. */
const placement: ImagePlacement = {
  source: "00000000-0000-4000-8000-0000000000bb" as ElementId,
  assetId: asset,
  matrix: { a: 0, b: 2000, c: -1000, d: 0, e: 100, f: 50 },
};
const bitmap: Bitmap = { width: 400, height: 200 };

const apply = (m: readonly number[], x: number, y: number) => ({
  x: (m[0] ?? 0) * x + (m[2] ?? 0) * y + (m[4] ?? 0),
  y: (m[1] ?? 0) * x + (m[3] ?? 0) * y + (m[5] ?? 0),
});

describe("image layer", () => {
  it("maps bitmap corners onto the placement's corners on screen", () => {
    const m = pixelToScreen(placement, bitmap, view);
    // Bitmap top-left is the image's (u, v) = (0, 1); bottom-right is (1, 0).
    const topLeft = worldToScreen(view, applyAffine(placement.matrix, vec2(0, 1)));
    const bottomRight = worldToScreen(view, applyAffine(placement.matrix, vec2(1, 0)));
    expect(apply(m, 0, 0).x).toBeCloseTo(topLeft.x);
    expect(apply(m, 0, 0).y).toBeCloseTo(topLeft.y);
    expect(apply(m, 400, 200).x).toBeCloseTo(bottomRight.x);
    expect(apply(m, 400, 200).y).toBeCloseTo(bottomRight.y);
  });

  it("draws only placements whose bitmap is ready, faded", () => {
    const context: ImageContext<Bitmap> = {
      save: vi.fn(),
      restore: vi.fn(),
      transform: vi.fn(),
      globalAlpha: 1,
      drawImage: vi.fn(),
    };
    const other = { ...placement, assetId: "00000000-0000-4000-8000-0000000000cc" as AssetId };
    expect(drawImages(context, [placement, other], new Map([[asset, bitmap]]), view)).toBe(1);
    expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0);
    expect(context.globalAlpha).toBeLessThan(1);
  });

  it("lays a drawing's own pictures over their rectangle, at full strength", () => {
    const context = { drawImage: vi.fn(), imageSmoothingQuality: "low" as const };
    const picture = {} as ImageBitmap;
    const rect = { x: 500, y: 250, w: 200, h: 100 };
    drawPictures(context, [{ bitmap: picture, rect }], view);
    expect(context.drawImage).toHaveBeenCalledWith(picture, 400, 250, 100, 50);
    expect(context.imageSmoothingQuality).toBe("high");
  });

  it("fills the canvas with a view's background, on a sheet only the viewport's rectangle", () => {
    const context = { clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const color = [1, 0, 0] as const;
    drawPapers(context, [{ color }, { color, rect: { x: 500, y: 250, w: 200, h: 100 } }], view);
    expect(context.fillRect).toHaveBeenNthCalledWith(1, 0, 0, 800, 600);
    expect(context.fillRect).toHaveBeenNthCalledWith(2, 400, 250, 100, 50);
    expect(context.fillStyle).toBe("rgb(255 0 0)");
  });
});
