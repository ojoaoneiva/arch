/**
 * Writes the plan as a vector PDF (M1.8) with pdf-lib (MIT): lines and arcs as strokes with pen
 * widths in paper mm, texts in Helvetica, base images under the drawing. SEC-06: the document
 * carries no producer, creator, author, title or dates (pdf-lib's metadata update is off).
 */
import {
  concatTransformationMatrix,
  drawObject,
  lineTo,
  moveTo,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setLineWidth,
  setStrokingRgbColor,
  StandardFonts,
  stroke,
  closePath,
  fill,
  setFillingRgbColor,
  degrees,
  type PDFFont,
  PDFOperator,
  PDFOperatorNames,
  type PDFPage,
} from "pdf-lib";
import { applyAffine, compose, type Affine2, type ImageMime, type Vec2 } from "@grafita/core";
import type { DxfShape } from "../dxf/dxf-write.ts";
import { extentOf, layoutFor, PT_PER_MM, shapesPoints } from "./pdf-layout.ts";
import { penWidth, type PenCategory } from "./pen-weights.ts";

/** Pen width per kind of line, in paper millimetres. */
export const PEN_MM = { detail: 0.25, dimension: 0.18, hatch: 0.13 } as const;
export type Pen = keyof typeof PEN_MM;

/** Red, green and blue from 0 to 1. */
export type PdfColor = readonly [number, number, number];

export interface PdfItem {
  readonly shape: DxfShape;
  readonly pen: Pen;
  /** Ink of lines, texts and fills (M3: blue and red annotations); grey by pen when absent. */
  readonly color?: PdfColor | undefined;
  /** The kind of line, for a width by scale (M5C.15); the pen's fixed width when absent. */
  readonly category?: PenCategory | undefined;
  /** The scale of the view the item comes from; the page's when absent. */
  readonly scale?: number | undefined;
  /** The width of the view's style, in paper millimetres, over the pen's (M10.24). */
  readonly width?: number | undefined;
  /** Floors and their patterns: painted, lines and all, under the other fills. */
  readonly ground?: true | undefined;
}

/** A background under part of the page, in the units of the items. */
export interface PdfPaper {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly color: PdfColor;
}

export interface PdfImage {
  readonly mime: ImageMime;
  /** Base64 bytes. */
  readonly data: string;
  /** Unit square (y up) → plan mm. */
  readonly matrix: Affine2;
}

export interface PdfInput {
  readonly items: readonly PdfItem[];
  readonly images: readonly PdfImage[];
  readonly papers?: readonly PdfPaper[] | undefined;
  /** The note printed in the corner, from the scale denominator (translated by the caller). */
  readonly caption: (scale: number) => string;
}

/** Cap height of Helvetica as a share of its font size. */
const CAP_HEIGHT = 0.718;
const GRAY = 0.45;
const ARC_STEP = Math.PI / 32;

const arcPoints = (c: Vec2, r: number, start: number, sweep: number): Vec2[] => {
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / ARC_STEP));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = start + (sweep * i) / steps;
    return { x: c.x + r * Math.cos(angle), y: c.y + r * Math.sin(angle) };
  });
};

const pathOf = (shape: DxfShape): readonly Vec2[] => {
  switch (shape.kind) {
    case "line":
      return [shape.a, shape.b];
    case "polyline":
      return shape.closed && shape.points[0] ? [...shape.points, shape.points[0]] : shape.points;
    case "circle":
      return arcPoints(shape.center, shape.radius, 0, 2 * Math.PI);
    case "arc":
      return arcPoints(shape.center, shape.radius, shape.startAngle, shape.sweep);
    case "text":
    case "fill":
      return [];
  }
};

const closedPath = (ring: readonly Vec2[], m: Affine2): PDFOperator[] => {
  const [first, ...rest] = ring.map((p) => applyAffine(m, p));
  if (first === undefined) return [];
  return [moveTo(first.x, first.y), ...rest.map((p) => lineTo(p.x, p.y)), closePath()];
};

export const drawPapers = (page: PDFPage, papers: readonly PdfPaper[], m: Affine2): void => {
  const items = papers.map(({ x, y, w, h, color }): PdfItem => {
    const points = [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];
    return { shape: { kind: "fill", points, shade: 1 }, pen: "detail", color };
  });
  drawFills(page, items, m);
};

/** The floors with their patterns, then the other fills under their lines, then the texts. */
export const drawItems = (
  page: PDFPage,
  font: PDFFont,
  items: readonly PdfItem[],
  { m, scale }: { readonly m: Affine2; readonly scale?: number },
): void => {
  const floors = items.filter((i) => i.ground === true);
  for (const layer of [floors, items.filter((i) => i.ground !== true)]) {
    drawFills(page, layer, m);
    drawLines(page, layer, m, scale);
  }
  for (const item of items) drawText(page, font, item, m);
};

/** Fills go under every line, in the order given (the caller sorts them). */
export const drawFills = (page: PDFPage, items: readonly PdfItem[], m: Affine2): void => {
  for (const { shape, color } of items) {
    if (shape.kind !== "fill" || shape.points.length < 3) continue;
    const [r, g, b] = color ?? [shape.shade, shape.shade, shape.shade];
    page.pushOperators(
      pushGraphicsState(),
      setFillingRgbColor(r, g, b),
      ...[shape.points, ...(shape.holes ?? [])].flatMap((ring) => closedPath(ring, m)),
      // Even-odd: a point inside a hole is crossed twice, so it stays empty.
      shape.holes === undefined ? fill() : PDFOperator.of(PDFOperatorNames.FillEvenOdd),
      popGraphicsState(),
    );
  }
};

const strokeOps = (path: readonly Vec2[], m: Affine2): PDFOperator[] => {
  const [first, ...rest] = path.map((p) => applyAffine(m, p));
  if (first === undefined || rest.length === 0) return [];
  return [moveTo(first.x, first.y), ...rest.map((p) => lineTo(p.x, p.y)), stroke()];
};

const inkOf = (item: PdfItem): PdfColor => {
  const shade = item.pen === "hatch" ? GRAY : 0;
  return item.color ?? [shade, shade, shade];
};

/** The item's width on paper: by its kind and scale, or its pen's. */
const widthOf = (item: PdfItem, scale: number | undefined): number => {
  if (item.width !== undefined) return item.width;
  const at = item.scale ?? scale;
  return item.category === undefined || at === undefined
    ? PEN_MM[item.pen]
    : penWidth(item.category, at);
};

/** Strokes grouped by width and ink, one graphics state per group; `scale`: the page's. */
export const drawLines = (
  page: PDFPage,
  items: readonly PdfItem[],
  m: Affine2,
  scale?: number,
): void => {
  const groups = new Map<string, { width: number; ink: PdfColor; items: PdfItem[] }>();
  for (const item of items) {
    const ink = inkOf(item);
    const width = widthOf(item, scale);
    const key = `${String(width)}:${ink.join(",")}`;
    const group = groups.get(key) ?? { width, ink, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }
  for (const { width, ink, items: list } of groups.values()) {
    const ops = list.flatMap((item) => strokeOps(pathOf(item.shape), m));
    if (ops.length === 0) continue;
    page.pushOperators(
      pushGraphicsState(),
      setLineWidth(width * PT_PER_MM),
      setStrokingRgbColor(...ink),
      ...ops,
      popGraphicsState(),
    );
  }
};

/** Characters the standard font cannot encode become "?". */
export const encodable = (font: PDFFont, text: string): string => {
  const known = new Set(font.getCharacterSet());
  return Array.from(text, (c) => (known.has(c.codePointAt(0) ?? 0) ? c : "?")).join("");
};

const ALIGN_SHIFT = { left: 0, center: 0.5, right: 1 } as const;

/** A text item; `m` maps drawing mm to points with no rotation (m.a is the scale). */
export const drawText = (page: PDFPage, font: PDFFont, item: PdfItem, m: Affine2): void => {
  const { shape } = item;
  if (shape.kind !== "text") return;
  const size = (shape.height * m.a) / CAP_HEIGHT;
  const text = encodable(font, shape.text);
  const at = applyAffine(m, shape.position);
  const shift = font.widthOfTextAtSize(text, size) * ALIGN_SHIFT[shape.align ?? "left"];
  page.drawText(text, {
    x: at.x - shift * Math.cos(shape.rotation),
    y: at.y - shift * Math.sin(shape.rotation),
    size,
    font,
    rotate: degrees((shape.rotation * 180) / Math.PI),
    color: rgb(...(item.color ?? [0, 0, 0])),
  });
};

export const drawImages = async (
  doc: PDFDocument,
  page: PDFPage,
  images: readonly PdfImage[],
  m: Affine2,
): Promise<void> => {
  for (const image of images) {
    const embedded =
      image.mime === "image/png" ? await doc.embedPng(image.data) : await doc.embedJpg(image.data);
    const name = page.node.newXObject("Image", embedded.ref);
    const t = compose(image.matrix, m);
    page.pushOperators(
      pushGraphicsState(),
      concatTransformationMatrix(t.a, t.b, t.c, t.d, t.e, t.f),
      drawObject(name),
      popGraphicsState(),
    );
  }
};

export const writePdf = async (input: PdfInput): Promise<Uint8Array> => {
  const corners = input.images.flatMap((image) =>
    [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ].map((p) => applyAffine(image.matrix, p)),
  );
  const layout = layoutFor(
    extentOf([...shapesPoints(input.items.map((i) => i.shape)), ...corners]),
  );
  const doc = await PDFDocument.create({ updateMetadata: false });
  const page = doc.addPage([layout.width * PT_PER_MM, layout.height * PT_PER_MM]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  drawPapers(page, input.papers ?? [], layout.matrix);
  await drawImages(doc, page, input.images, layout.matrix);
  drawItems(page, font, input.items, { m: layout.matrix, scale: layout.scale });
  const caption = encodable(font, input.caption(layout.scale));
  const size = 9;
  page.drawText(caption, {
    x: (layout.width - 10) * PT_PER_MM - font.widthOfTextAtSize(caption, size),
    y: 6 * PT_PER_MM,
    size,
    font,
  });
  return doc.save();
};
