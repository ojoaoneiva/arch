/**
 * The pictures under Brutalista sections (M10.23), painted by the working 3D engine once for each
 * derived drawing: another model or view makes another one. One hidden WebGL context serves all.
 */
import type { PdfImage } from "@grafita/interop";
import { createTonePainter, type TonePainter } from "@grafita/render3d";
import type { ToneView } from "@grafita/views";
import { useEffect, useState } from "react";
import type { PlacedTones } from "../editor/drawing-tones.ts";
import { base64Of } from "../editor/exchange/import-library.ts";

/** Longest side in pixels: enough for a screen, and for 250 dpi across an A2. */
const SCREEN_SIDE = 2560;
const PRINT_SIDE = 4096;

let painter: TonePainter | undefined;

const paint = (view: ToneView, side: number): ImageBitmap | undefined => {
  try {
    painter ??= createTonePainter();
    return painter.paint(view, side);
  } catch {
    // Without WebGL the drawing keeps its lines and its cut, which are vectors.
    return undefined;
  }
};

const known = new WeakMap<ToneView, ImageBitmap>();

/** The pictures ready to draw; the ones missing are painted after the lines are on screen. */
export const useTonePictures = (
  tones: readonly PlacedTones[],
): ReadonlyMap<ToneView, ImageBitmap> => {
  const [ready, setReady] = useState<ReadonlyMap<ToneView, ImageBitmap>>(new Map());
  useEffect(() => {
    if (tones.length === 0) return undefined;
    const timer = setTimeout(() => {
      const next = new Map<ToneView, ImageBitmap>();
      for (const { view } of tones) {
        const picture = known.get(view) ?? paint(view, SCREEN_SIDE);
        if (picture === undefined) continue;
        known.set(view, picture);
        next.set(view, picture);
      }
      setReady(next);
    });
    return () => {
      clearTimeout(timer);
    };
  }, [tones]);
  return ready;
};

/** The same pictures as PNG for the PDF, sharper. */
export const tonePdfImages = async (tones: readonly PlacedTones[]): Promise<PdfImage[]> => {
  const images: PdfImage[] = [];
  for (const { view, rect } of tones) {
    const picture = paint(view, PRINT_SIDE);
    if (picture === undefined) continue;
    const canvas = new OffscreenCanvas(picture.width, picture.height);
    canvas.getContext("2d")?.drawImage(picture, 0, 0);
    picture.close();
    const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
    const matrix = { a: rect.w, b: 0, c: 0, d: rect.h, e: rect.x, f: rect.y };
    images.push({ mime: "image/png", data: base64Of(bytes), matrix });
  }
  return images;
};
