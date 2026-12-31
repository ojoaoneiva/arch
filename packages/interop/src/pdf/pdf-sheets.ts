/**
 * Sheets as a vector PDF (M3.6): one page per sheet at its paper size, drawn 1:1 from paper
 * millimetres (the views were already scaled when the sheet was laid out). Same pens, inks and
 * Helvetica as the plan PDF; Helvetica's WinAnsi set covers Portuguese (á, ç, ã, õ, ², º).
 * SEC-06: no producer, creator, author, title or dates.
 */
import { PDFDocument, StandardFonts } from "pdf-lib";
import type { Affine2 } from "@grafita/core";
import { PT_PER_MM } from "./pdf-layout.ts";
import {
  drawImages,
  drawItems,
  drawPapers,
  type PdfImage,
  type PdfItem,
  type PdfPaper,
} from "./pdf-write.ts";

export interface PdfSheet {
  /** Paper size in millimetres. */
  readonly width: number;
  readonly height: number;
  readonly items: readonly PdfItem[];
  readonly papers?: readonly PdfPaper[] | undefined;
  readonly images?: readonly PdfImage[] | undefined;
}

/** Paper mm to PDF points: both have y up and the origin at the lower left corner. */
const PAPER: Affine2 = { a: PT_PER_MM, b: 0, c: 0, d: PT_PER_MM, e: 0, f: 0 };

/** Pages limit: a set bigger than this is not something one prints at once. */
export const PDF_MAX_SHEETS = 500;

export const writeSheetsPdf = async (sheets: readonly PdfSheet[]): Promise<Uint8Array> => {
  const doc = await PDFDocument.create({ updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const sheet of sheets.slice(0, PDF_MAX_SHEETS)) {
    const page = doc.addPage([sheet.width * PT_PER_MM, sheet.height * PT_PER_MM]);
    drawPapers(page, sheet.papers ?? [], PAPER);
    await drawImages(doc, page, sheet.images ?? [], PAPER);
    drawItems(page, font, sheet.items, { m: PAPER });
  }
  return doc.save();
};
