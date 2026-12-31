/**
 * Sheets as PDF input (M3.6): every primitive of the laid-out sheet with its pen and the ink of
 * its view's style (M10.24), so the page has the colours of the screen. Paper millimetres go to
 * the PDF as they are.
 */
import type { PdfImage, PdfItem, PdfPaper, PdfSheet, Pen } from "@grafita/interop";
import {
  inkOf,
  isGround,
  paintOrder,
  primitiveColor,
  type Inks,
  type Paper,
} from "@grafita/render2d";
import type { DrawingPrimitive, LineStyle, SheetLayout } from "@grafita/views";
import { sheetInks, WORKING_INKS } from "../drawing-inks.ts";
import { INTERFACE_ONLY, shapeOf } from "./export-drawing.ts";
import { penCategory } from "./pen-categories.ts";

const THIN: ReadonlySet<LineStyle> = new Set(["hatch", "beyond", "object", "floor"]);

const penOf = (style: LineStyle): Pen => {
  if (style === "dimension") return "dimension";
  return THIN.has(style) ? "hatch" : "detail";
};

/** Every drawn primitive as a PDF item, in painting order and in its style's colour. */
export const inkedItems = (
  primitives: readonly DrawingPrimitive[],
  inks: Inks,
  scaled: (p: DrawingPrimitive) => Partial<PdfItem>,
): PdfItem[] =>
  // A union under its pieces has a tone of its own; only its lines may be interface.
  paintOrder(primitives.filter((p) => p.kind === "fill" || !INTERFACE_ONLY.has(p.style))).map(
    (p) => {
      const { style } = inkOf(inks, p.source);
      const width = p.kind === "fill" || p.kind === "text" ? undefined : style.widths[p.style];
      return {
        shape: shapeOf(p),
        pen: penOf(p.style),
        color: primitiveColor(style, p),
        ...(isGround(p) ? { ground: true as const } : {}),
        ...(width === undefined ? {} : { width }),
        ...scaled(p),
      };
    },
  );

/**
 * The sheet's items; a line drawn by a viewport prints with the pen of its kind at its view's
 * scale (M5C.15), the sheet's own lines (frame, title block) with their fixed pens.
 */
export const sheetPdfItems = (
  primitives: readonly DrawingPrimitive[],
  scales: ReadonlyMap<string, number> = new Map(),
  inks: Inks = WORKING_INKS,
): PdfItem[] =>
  inkedItems(primitives, inks, (p) => {
    const scale = scales.get(p.source);
    return scale === undefined ? {} : { category: penCategory(p), scale };
  });

export const pdfPapers = (papers: readonly Paper[]): PdfPaper[] =>
  papers.flatMap(({ rect, color }) => (rect === undefined ? [] : [{ ...rect, color }]));

/** `images` holds, sheet by sheet, the pictures under its views (M10.23). */
export const pdfSheets = (
  layouts: readonly SheetLayout[],
  images: readonly (readonly PdfImage[])[] = [],
): PdfSheet[] =>
  layouts.map((layout, i) => {
    const { inks, papers } = sheetInks(layout);
    const scales = new Map(layout.viewports.map((v) => [v.view as string, v.scale]));
    return {
      width: layout.width,
      height: layout.height,
      papers: pdfPapers(papers),
      images: images[i] ?? [],
      items: sheetPdfItems(layout.primitives, scales, inks),
    };
  });
