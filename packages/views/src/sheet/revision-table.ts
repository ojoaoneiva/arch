/**
 * The revision table of a sheet (M5.6): the last revisions issued, newest on top, in a strip as
 * wide as the title block sitting right on it. Columns: code, date and what changed.
 */
import type { ElementId, Sheet } from "@grafita/core";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { ViewFormat } from "../view/view-format.ts";
import { paperRect, paperText } from "./paper.ts";
import { TITLE_BLOCK } from "./title-block.ts";

export const REVISION_ROWS = 5;
const ROW = 5;
const CODE = 16;
const DATE = 26;
const TEXT = 2;

/** The table with its lower right corner at `corner` (the title block's top right). */
export const revisionTable = (
  sheet: Sheet,
  format: ViewFormat,
  corner: { readonly x: number; readonly y: number },
): DrawingPrimitive[] => {
  const revisions = (sheet.revisions ?? []).slice(-REVISION_ROWS).reverse();
  if (revisions.length === 0) return [];
  const source = sheet.id as unknown as ElementId;
  const left = corner.x - TITLE_BLOCK.width;
  const text = paperText(source);
  const rows = [
    {
      code: format.text("titleBlock.revision"),
      date: format.text("titleBlock.revisionDate"),
      description: format.text("titleBlock.revisionDescription"),
    },
    ...revisions.map((r) => ({ ...r, date: r.date === "" ? "" : format.date(r.date) })),
  ];
  return rows.flatMap((r, i) => {
    const y = corner.y + (rows.length - 1 - i) * ROW;
    return [
      ...paperRect(source, { x: left, y, w: CODE, h: ROW }),
      ...paperRect(source, { x: left + CODE, y, w: DATE, h: ROW }),
      ...paperRect(source, {
        x: left + CODE + DATE,
        y,
        w: TITLE_BLOCK.width - CODE - DATE,
        h: ROW,
      }),
      text({ x: left + 1.5, y: y + 1.5 }, r.code, TEXT),
      text({ x: left + CODE + 1.5, y: y + 1.5 }, r.date, TEXT),
      text({ x: left + CODE + DATE + 1.5, y: y + 1.5 }, r.description, TEXT),
    ];
  });
};
