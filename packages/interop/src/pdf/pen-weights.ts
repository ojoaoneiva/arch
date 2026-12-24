/**
 * Pen widths by scale (M5C.15, ADR-058, values HIPÓTESE until the author confirms them): the
 * thickness on paper of each kind of line, for the scale its view is drawn at. A finer scale
 * (1:20) draws thicker cut lines than a coarser one (1:200), so the drawing reads the same
 * on paper. The steps keep the 1:2:4 ratio of thin, wide and extra-wide lines of the Brazilian
 * line standard; no text of the standard is reproduced (rule 9).
 */

/** Cut (walls and what the plane cuts), seen and beyond, frames and objects, fine annotation. */
export const PEN_CATEGORIES = ["cut", "view", "object", "fine"] as const;
export type PenCategory = (typeof PEN_CATEGORIES)[number];

type Row = Readonly<Record<PenCategory, number>>;

/** Each row applies up to its scale denominator, in paper millimetres. */
const TABLE: readonly (readonly [number, Row])[] = [
  [25, { cut: 0.7, view: 0.35, object: 0.25, fine: 0.18 }],
  [50, { cut: 0.5, view: 0.25, object: 0.18, fine: 0.13 }],
  [100, { cut: 0.35, view: 0.18, object: 0.13, fine: 0.13 }],
  [Number.POSITIVE_INFINITY, { cut: 0.25, view: 0.13, object: 0.13, fine: 0.13 }],
];

/** The width on paper of a `category` line in a view at 1:`scale`. */
export const penWidth = (category: PenCategory, scale: number): number => {
  const row = TABLE.find(([upTo]) => scale <= upTo) ?? TABLE[TABLE.length - 1];
  return row === undefined ? 0.25 : row[1][category];
};
