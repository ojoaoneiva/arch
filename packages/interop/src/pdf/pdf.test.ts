import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { fitScale, layoutFor, PT_PER_MM } from "./pdf-layout.ts";
import { writePdf, type PdfItem } from "./pdf-write.ts";

/** Smallest valid PNG: 1 × 1 transparent pixel. */
const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const items: PdfItem[] = [
  { shape: { kind: "line", a: { x: 0, y: 0 }, b: { x: 10_000, y: 0 } }, pen: "detail" },
  { shape: { kind: "circle", center: { x: 5000, y: 3000 }, radius: 500 }, pen: "detail" },
  {
    shape: { kind: "arc", center: { x: 0, y: 0 }, radius: 800, startAngle: 0, sweep: 1 },
    pen: "dimension",
  },
  {
    shape: {
      kind: "polyline",
      points: [
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 100 },
      ],
      closed: true,
    },
    pen: "hatch",
  },
  {
    shape: {
      kind: "text",
      position: { x: 2000, y: 2000 },
      text: "Sala ção 中",
      height: 125,
      rotation: 0.3,
      align: "center",
    },
    pen: "detail",
  },
];

describe("PDF", () => {
  it("picks the smallest standard scale that fits the sheet", () => {
    expect(fitScale(10_000, 6000, 400, 277)).toBe(25);
    expect(fitScale(10_001, 6000, 400, 277)).toBe(50);
    expect(fitScale(1e9, 1, 400, 277)).toBe(5000);
    const portrait = layoutFor({ min: { x: 0, y: 0 }, max: { x: 1000, y: 20_000 } });
    expect(portrait).toMatchObject({ width: 297, height: 420, scale: 50 });
    const centred = layoutFor({ min: { x: 0, y: 0 }, max: { x: 10_000, y: 6000 } });
    expect(centred.matrix.e + 5000 * centred.matrix.a).toBeCloseTo(210 * PT_PER_MM);
    expect(layoutFor(undefined).scale).toBe(1);
  });

  it("writes a one-page A3 PDF without metadata", async () => {
    const bytes = await writePdf({
      items,
      images: [
        { mime: "image/png", data: PNG_1X1, matrix: { a: 2000, b: 0, c: 0, d: 2000, e: 0, f: 0 } },
      ],
      caption: (scale) => `Escala 1:${String(scale)}`,
    });
    const text = new TextDecoder("latin1").decode(bytes);
    expect(text.startsWith("%PDF-")).toBe(true);
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(doc.getPageCount()).toBe(1);
    expect(doc.getPage(0).getWidth()).toBeCloseTo(420 * PT_PER_MM);
    expect(doc.getProducer()).toBeUndefined();
    expect(doc.getCreator()).toBeUndefined();
    expect(doc.getAuthor()).toBeUndefined();
    expect(doc.getCreationDate()).toBeUndefined();
  });

  it("draws open polylines, left text and JPEG images, and skips empty pens", async () => {
    const jpeg = Uint8Array.from([
      0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 1, 0, 1, 3, 1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0, 0xff,
      0xd9,
    ]);
    const bytes = await writePdf({
      items: [
        {
          shape: {
            kind: "polyline",
            points: [
              { x: 0, y: 0 },
              { x: 10, y: 5 },
            ],
            closed: false,
          },
          pen: "detail",
        },
        { shape: { kind: "polyline", points: [], closed: true }, pen: "hatch" },
        {
          shape: {
            kind: "fill",
            points: [
              { x: 0, y: 0 },
              { x: 10, y: 0 },
              { x: 10, y: 10 },
            ],
            shade: 0.4,
          },
          pen: "detail",
        },
        { shape: { kind: "fill", points: [{ x: 0, y: 0 }], shade: 0.4 }, pen: "detail" },
        {
          shape: { kind: "text", position: { x: 0, y: 0 }, text: "A", height: 100, rotation: 0 },
          pen: "detail",
        },
      ],
      images: [
        {
          mime: "image/jpeg",
          data: Buffer.from(jpeg).toString("base64"),
          matrix: { a: 10, b: 0, c: 0, d: 10, e: 0, f: 0 },
        },
      ],
      caption: () => "",
    });
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1);
  });
});
