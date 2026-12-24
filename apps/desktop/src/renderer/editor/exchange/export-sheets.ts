/**
 * Sheets as PDF input (M3.6): every primitive of the laid-out sheet with its pen and ink. Notes
 * print red and electrical annotations blue, as on the approved boards; what lies beyond a
 * section cut prints with the thin hatch pen. Paper millimetres go to the PDF as they are.
 */
import type { PdfColor, PdfItem, PdfSheet, Pen } from "@grafita/interop";
import type { DrawingPrimitive, FillTone, LineStyle, SheetLayout } from "@grafita/views";
import { INTERFACE_ONLY, shapeOf } from "./export-drawing.ts";

export const NOTE_INK: PdfColor = [0.75, 0.15, 0.11];
export const ELECTRICAL_INK: PdfColor = [0.11, 0.31, 0.72];

const LINE_INK: Partial<Record<LineStyle, PdfColor>> = {
  note: NOTE_INK,
  electrical: ELECTRICAL_INK,
};
const FILL_INK: Partial<Record<FillTone, PdfColor>> = {
  note: NOTE_INK,
  electrical: ELECTRICAL_INK,
};

const sheetPen = (style: LineStyle): Pen => {
  if (style === "dimension") return "dimension";
  return ["hatch", "beyond", "object", "floor"].includes(style) ? "hatch" : "detail";
};

const inkOf = (p: DrawingPrimitive): PdfColor | undefined =>
  p.kind === "fill" ? FILL_INK[p.tone] : LINE_INK[p.style];

export const sheetPdfItems = (primitives: readonly DrawingPrimitive[]): PdfItem[] =>
  primitives
    .filter((p) => !INTERFACE_ONLY.has(p.style))
    .map((p) => ({ shape: shapeOf(p), pen: sheetPen(p.style), color: inkOf(p) }));

export const pdfSheets = (layouts: readonly SheetLayout[]): PdfSheet[] =>
  layouts.map((layout) => ({
    width: layout.width,
    height: layout.height,
    items: sheetPdfItems(layout.primitives),
  }));
