/**
 * The drawn plan as PDF input (M1.8): every shape in the ink of the open view's style, over the
 * style's background (M10.24), plus the base images with their bytes from the project's assets.
 */
import { GLB_MIME, MESH_MIME, type Model } from "@grafita/core";
import type { PdfImage, PdfItem, PdfPaper } from "@grafita/interop";
import type { Inks, Paper } from "@grafita/render2d";
import { boundsOf, type DrawingPrimitive, type ImagePlacement } from "@grafita/views";
import { WORKING_INKS } from "../drawing-inks.ts";
import { inkedItems } from "./export-sheets.ts";
import { penCategory } from "./pen-categories.ts";

export const pdfItems = (
  primitives: readonly DrawingPrimitive[],
  inks: Inks = WORKING_INKS,
): PdfItem[] => inkedItems(primitives, inks, (p) => ({ category: penCategory(p) }));

/** On paper, millimetres of background past the drawing. */
const MARGIN = 5;

/** The open view's background under its drawing: the canvas has none of its own size. */
export const pdfBackground = (
  primitives: readonly DrawingPrimitive[],
  inks: Inks,
  papers: readonly Paper[],
): PdfPaper[] => {
  const box = boundsOf(primitives);
  if (box === undefined) return [];
  const m = MARGIN * inks.base.unit;
  const rect = { x: box.x - m, y: box.y - m, w: box.w + 2 * m, h: box.h + 2 * m };
  return papers.map((paper) => ({ ...(paper.rect ?? rect), color: paper.color }));
};

export const pdfImages = (model: Model, images: readonly ImagePlacement[]): PdfImage[] =>
  images.flatMap((image) => {
    const asset = model.assets.get(image.assetId);
    // Only pictures go to the PDF: an image element pointing at a mesh or model is skipped.
    return asset === undefined || asset.mime === MESH_MIME || asset.mime === GLB_MIME
      ? []
      : [{ mime: asset.mime, data: asset.data, matrix: image.matrix }];
  });
