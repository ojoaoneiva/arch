/**
 * Draws base images (M1.7) with the Canvas 2D API on a canvas under the WebGL plan, so the
 * drawing stays on top. Images are drawn faded (BASE_IMAGE_ALPHA) to keep the lines readable.
 *
 * Geometry note: an image placement maps the unit square (u, v), v up, onto the plan; a bitmap
 * pixel (px, py) has py down, so u = px / pw and v = 1 − py / ph. Chaining that with the plan →
 * screen conversion of the viewport gives one affine matrix from bitmap pixels to the screen,
 * which the canvas applies with `transform` before `drawImage`.
 */
import type { AssetId } from "@grafita/core";
import type { ImagePlacement } from "@grafita/views";
import type { Rgb } from "../buffers/line-buffers.ts";
import { css } from "../text/text-layer.ts";
import { worldToScreen, type Viewport } from "../viewport/viewport.ts";

export const BASE_IMAGE_ALPHA = 0.6;

/** A decoded picture: anything the canvas can draw that knows its pixel size. */
export interface Bitmap {
  readonly width: number;
  readonly height: number;
}

/** A view's background (M10.24): its rectangle on the drawing, or the whole canvas without one. */
export interface Paper {
  readonly color: Rgb;
  readonly rect?: {
    readonly x: number;
    readonly y: number;
    readonly w: number;
    readonly h: number;
  };
}

export type ImageContext<B extends Bitmap> = Pick<
  CanvasRenderingContext2D,
  "save" | "restore" | "transform" | "globalAlpha"
> & { readonly drawImage: (image: B, dx: number, dy: number) => void };

type Matrix = readonly [number, number, number, number, number, number];

/** Bitmap pixels → screen pixels for one placement (see the note above). */
export const pixelToScreen = (
  placement: ImagePlacement,
  bitmap: Bitmap,
  view: Viewport,
): Matrix => {
  const { a, b, c, d, e, f } = placement.matrix;
  const k = view.mmPerPixel;
  const pw = bitmap.width;
  const ph = bitmap.height;
  return [
    a / pw / k,
    -b / pw / k,
    -c / ph / k,
    d / ph / k,
    view.width / 2 + (c + e - view.center.x) / k,
    view.height / 2 - (d + f - view.center.y) / k,
  ];
};

/** Clears the canvas and paints the backgrounds; the images go over them. */
export const drawPapers = (
  context: Pick<CanvasRenderingContext2D, "clearRect" | "fillStyle" | "fillRect">,
  papers: readonly Paper[],
  view: Viewport,
): void => {
  context.clearRect(0, 0, view.width, view.height);
  for (const { color, rect } of papers) {
    Object.assign(context, { fillStyle: css(color) });
    if (rect === undefined) context.fillRect(0, 0, view.width, view.height);
    else {
      const at = worldToScreen(view, { x: rect.x, y: rect.y + rect.h });
      context.fillRect(at.x, at.y, rect.w / view.mmPerPixel, rect.h / view.mmPerPixel);
    }
  }
};

export interface Picture {
  readonly bitmap: ImageBitmap;
  /** Its rectangle on the drawing. */
  readonly rect: NonNullable<Paper["rect"]>;
}

/** Pictures that are part of the drawing (a section's tones, M10.23): at full strength. */
export const drawPictures = (
  context: Pick<CanvasRenderingContext2D, "drawImage" | "imageSmoothingQuality">,
  pictures: readonly Picture[],
  view: Viewport,
): void => {
  Object.assign(context, { imageSmoothingQuality: "high" });
  for (const { bitmap, rect } of pictures) {
    const at = worldToScreen(view, { x: rect.x, y: rect.y + rect.h });
    const { mmPerPixel } = view;
    context.drawImage(bitmap, at.x, at.y, rect.w / mmPerPixel, rect.h / mmPerPixel);
  }
};

/** Draws every placement whose bitmap is ready; returns how many were drawn. */
export const drawImages = <B extends Bitmap>(
  context: ImageContext<B>,
  placements: readonly ImagePlacement[],
  bitmaps: ReadonlyMap<AssetId, B>,
  view: Viewport,
): number => {
  let drawn = 0;
  for (const placement of placements) {
    const bitmap = bitmaps.get(placement.assetId);
    if (bitmap === undefined) continue;
    context.save();
    Object.assign(context, { globalAlpha: BASE_IMAGE_ALPHA });
    context.transform(...pixelToScreen(placement, bitmap, view));
    context.drawImage(bitmap, 0, 0);
    context.restore();
    drawn += 1;
  }
  return drawn;
};
