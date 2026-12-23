import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { PT_PER_MM } from "./pdf-layout.ts";
import { writeSheetsPdf } from "./pdf-sheets.ts";

describe("sheets PDF", () => {
  it("writes one page per sheet at its paper size, with coloured inks and no metadata", async () => {
    const bytes = await writeSheetsPdf([
      {
        width: 841,
        height: 594,
        items: [
          { shape: { kind: "line", a: { x: 20, y: 7 }, b: { x: 834, y: 7 } }, pen: "detail" },
          {
            shape: { kind: "line", a: { x: 100, y: 100 }, b: { x: 200, y: 100 } },
            pen: "detail",
            color: [0.11, 0.31, 0.72],
          },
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
            color: [0.75, 0.15, 0.11],
          },
          {
            shape: {
              kind: "text",
              position: { x: 300, y: 50 },
              text: "Revestimentos · área 10,66 m²",
              height: 2.5,
              rotation: 0,
              align: "left",
            },
            pen: "detail",
            color: [0.75, 0.15, 0.11],
          },
        ],
      },
      { width: 420, height: 297, items: [] },
    ]);
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    expect(doc.getPageCount()).toBe(2);
    const [w, h] = [doc.getPage(0).getWidth(), doc.getPage(0).getHeight()];
    expect(w).toBeCloseTo(841 * PT_PER_MM, 1);
    expect(h).toBeCloseTo(594 * PT_PER_MM, 1);
    expect(doc.getProducer()).toBeUndefined();
    expect(doc.getCreationDate()).toBeUndefined();
  });
});
