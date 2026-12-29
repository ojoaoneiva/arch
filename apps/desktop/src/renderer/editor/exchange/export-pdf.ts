/**
 * The drawn plan as PDF input (M1.8): the same shapes as the DXF export, each with the pen of
 * its line style, plus the base images with their bytes from the project's assets.
 */
import { GLB_MIME, MESH_MIME, type Model } from "@grafita/core";
import type { Pen, PdfImage, PdfItem } from "@grafita/interop";
import type { DrawingPrimitive, ImagePlacement, LineStyle } from "@grafita/views";
import { INTERFACE_ONLY, shapeOf } from "./export-drawing.ts";
import { penCategory } from "./pen-categories.ts";

const THIN: ReadonlySet<LineStyle> = new Set(["hatch", "object", "floor"]);

const penOf = (style: LineStyle): Pen => {
  if (style === "dimension") return style;
  return THIN.has(style) ? "hatch" : "detail";
};

export const pdfItems = (primitives: readonly DrawingPrimitive[]): PdfItem[] =>
  primitives
    .filter((p) => !INTERFACE_ONLY.has(p.style))
    .map((p) => ({ shape: shapeOf(p), pen: penOf(p.style), category: penCategory(p) }));

export const pdfImages = (model: Model, images: readonly ImagePlacement[]): PdfImage[] =>
  images.flatMap((image) => {
    const asset = model.assets.get(image.assetId);
    // Only pictures go to the PDF: an image element pointing at a mesh or model is skipped.
    return asset === undefined || asset.mime === MESH_MIME || asset.mime === GLB_MIME
      ? []
      : [{ mime: asset.mime, data: asset.data, matrix: image.matrix }];
  });
