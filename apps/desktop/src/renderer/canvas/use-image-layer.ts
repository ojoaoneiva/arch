/**
 * Draws the base images on the canvas under the plan. Each asset is decoded once, in this
 * sandboxed renderer, and only after its header passed the size check (a project file is
 * hostile input too, SEC-24); a picture that fails is simply not drawn.
 */
import type { AssetId, ImageAsset } from "@grafita/core";
import { imageSize } from "@grafita/interop";
import {
  drawImages,
  drawPapers,
  drawPictures,
  type Paper,
  type Picture,
  type Viewport,
} from "@grafita/render2d";
import type { ImagePlacement, ToneView } from "@grafita/views";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { PlacedTones } from "../editor/drawing-tones.ts";
import { bytesOfBase64 } from "../editor/exchange/place-image.ts";
import { useTonePictures } from "./tone-pictures.ts";

export interface ImageLayerInput {
  readonly images: readonly ImagePlacement[];
  readonly assets: ReadonlyMap<AssetId, ImageAsset>;
  readonly view: Viewport;
  readonly papers: readonly Paper[];
  readonly tones: readonly PlacedTones[];
}

const decode = async (asset: ImageAsset): Promise<ImageBitmap | undefined> => {
  const bytes = bytesOfBase64(asset.data);
  if (imageSize(bytes) === undefined) return undefined;
  try {
    return await createImageBitmap(new Blob([bytes], { type: asset.mime }));
  } catch {
    return undefined;
  }
};

/** Decoded bitmaps by asset; `version` changes when one more is ready. */
const useBitmaps = (
  images: readonly ImagePlacement[],
  assets: ReadonlyMap<AssetId, ImageAsset>,
): { readonly bitmaps: ReadonlyMap<AssetId, ImageBitmap>; readonly version: number } => {
  const cache = useRef(new Map<AssetId, ImageBitmap>());
  const pending = useRef(new Set<AssetId>());
  const [version, setVersion] = useState(0);
  useEffect(() => {
    for (const { assetId } of images) {
      const asset = assets.get(assetId);
      if (asset === undefined || cache.current.has(assetId) || pending.current.has(assetId)) {
        continue;
      }
      pending.current.add(assetId);
      void decode(asset).then((bitmap) => {
        if (bitmap === undefined) return;
        cache.current.set(assetId, bitmap);
        setVersion((v) => v + 1);
      });
    }
  }, [images, assets]);
  return { bitmaps: cache.current, version };
};

const placedPictures = (
  tones: readonly PlacedTones[],
  pictures: ReadonlyMap<ToneView, ImageBitmap>,
): Picture[] =>
  tones.flatMap(({ view, rect }) => {
    const bitmap = pictures.get(view);
    return bitmap === undefined ? [] : [{ bitmap, rect }];
  });

export const useImageLayer = (
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { images, assets, view, papers, tones }: ImageLayerInput,
): void => {
  const { bitmaps, version } = useBitmaps(images, assets);
  const pictures = useTonePictures(tones);
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas === null || context === null || context === undefined) return undefined;
    const frame = requestAnimationFrame(() => {
      const ratio = window.devicePixelRatio;
      canvas.width = Math.round(view.width * ratio);
      canvas.height = Math.round(view.height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawPapers(context, papers, view);
      drawPictures(context, placedPictures(tones, pictures), view);
      drawImages(context, images, bitmaps, view);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [canvasRef, images, bitmaps, version, view, papers, tones, pictures]);
};
