import { VIEW_STYLES } from "@grafita/core";
import { drawingStyle, primitiveColor } from "@grafita/render2d";
import type { DrawingPrimitive } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { inkedItems, pdfPapers } from "./export-sheets.ts";

const source = "e" as never;
const ring = [
  { x: 0, y: 0 },
  { x: 9, y: 0 },
  { x: 9, y: 9 },
];
const drawn: readonly DrawingPrimitive[] = [
  { kind: "fill", source, ring, tone: "ground", style: "detail" },
  { kind: "fill", source, ring, tone: "cut", style: "detail" },
  { kind: "fill", source, ring, tone: "glass", style: "detail" },
  { kind: "line", source, a: { x: 0, y: 0 }, b: { x: 9, y: 0 }, style: "outline" },
  { kind: "line", source, a: { x: 0, y: 0 }, b: { x: 9, y: 0 }, style: "object" },
];

describe("the theme of a printed view (M10.24)", () => {
  it("prints in every style the colour the screen shows, at the same width", () => {
    for (const name of VIEW_STYLES) {
      const style = drawingStyle(name, { color: "#b57b93", fill: 1 });
      const inks = { base: { style, unit: 50 } };
      for (const p of drawn) {
        const [item] = inkedItems([p], inks, () => ({}));
        expect(item?.color).toEqual(primitiveColor(style, p));
        if (p.kind === "line") expect(item?.width).toBe(style.widths[p.style]);
      }
    }
  });

  it("paints on the page only the backgrounds that have a place on the sheet", () => {
    const rect = { x: 1, y: 2, w: 3, h: 4 };
    expect(pdfPapers([{ color: [1, 0, 0] }, { color: [0, 1, 0], rect }])).toEqual([
      { ...rect, color: [0, 1, 0] },
    ]);
  });
});
