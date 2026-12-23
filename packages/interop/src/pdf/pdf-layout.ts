/**
 * Where the plan goes on paper (M1.8). The drawing is printed at a standard architectural scale
 * (1:50, 1:100…): the smallest one at which its extent fits an A3 sheet inside the margins,
 * turned to portrait when the drawing is taller than wide.
 *
 * Geometry note: plan millimetres → paper millimetres divides by the scale denominator and
 * centres the extent on the sheet; paper millimetres → PDF points multiplies by 72 / 25.4.
 * Both are one affine matrix (no rotation), and PDF's y points up like the plan's.
 */
import type { Affine2, Vec2 } from "@grafita/core";
import type { DxfShape } from "../dxf/dxf-write.ts";

export const PT_PER_MM = 72 / 25.4;
export const SHEET_MARGIN_MM = 10;
const A3 = { long: 420, short: 297 } as const;

export const STANDARD_SCALES = [
  1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 2000, 5000,
] as const;

export interface Extent {
  readonly min: Vec2;
  readonly max: Vec2;
}

export interface PdfLayout {
  /** Sheet size in paper mm. */
  readonly width: number;
  readonly height: number;
  /** Scale denominator: 50 means 1:50. */
  readonly scale: number;
  /** Plan mm → PDF points. */
  readonly matrix: Affine2;
}

const shapePoints = (shape: DxfShape): Vec2[] => {
  switch (shape.kind) {
    case "line":
      return [shape.a, shape.b];
    case "polyline":
    case "fill":
      return [...shape.points];
    case "circle":
    case "arc": {
      const { center: c, radius: r } = shape;
      return [
        { x: c.x - r, y: c.y - r },
        { x: c.x + r, y: c.y + r },
      ];
    }
    case "text":
      return [shape.position];
  }
};

/** Bounding box of every point; undefined for an empty drawing. */
export const extentOf = (points: Iterable<Vec2>): Extent | undefined => {
  let extent: Extent | undefined;
  for (const p of points) {
    extent =
      extent === undefined
        ? { min: p, max: p }
        : {
            min: { x: Math.min(extent.min.x, p.x), y: Math.min(extent.min.y, p.y) },
            max: { x: Math.max(extent.max.x, p.x), y: Math.max(extent.max.y, p.y) },
          };
  }
  return extent;
};

export const shapesPoints = (shapes: readonly DxfShape[]): Vec2[] => shapes.flatMap(shapePoints);

export const fitScale = (width: number, height: number, room: number, roomHigh: number): number =>
  STANDARD_SCALES.find((s) => width / s <= room && height / s <= roomHigh) ?? 5000;

export const layoutFor = (extent: Extent | undefined): PdfLayout => {
  const min = extent?.min ?? { x: 0, y: 0 };
  const max = extent?.max ?? { x: 0, y: 0 };
  const w = max.x - min.x;
  const h = max.y - min.y;
  const portrait = h > w;
  const width = portrait ? A3.short : A3.long;
  const height = portrait ? A3.long : A3.short;
  const m = 2 * SHEET_MARGIN_MM;
  const scale = fitScale(w, h, width - m, height - m);
  const k = PT_PER_MM / scale;
  const cx = (min.x + max.x) / 2;
  const cy = (min.y + max.y) / 2;
  return {
    width,
    height,
    scale,
    matrix: {
      a: k,
      b: 0,
      c: 0,
      d: k,
      e: (width / 2) * PT_PER_MM - cx * k,
      f: (height / 2) * PT_PER_MM - cy * k,
    },
  };
};
