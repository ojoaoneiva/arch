import { describe, expect, it } from "vitest";
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { drawingStyle } from "../theme/drawing-styles.ts";
import { DEFAULT_FILL_THEME } from "../theme/theme-colors.ts";
import { toFillBuffers } from "./fill-buffers.ts";
import { strokeQuad, toStrokeBuffers } from "./stroke-buffers.ts";

const a = "a" as ElementId;
const b = "b" as ElementId;
const square = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 10 },
];

describe("fill buffers", () => {
  it("triangulates fills relative to the origin, rooms first and cuts last, tinting selection", () => {
    const primitives: DrawingPrimitive[] = [
      { kind: "fill", source: a, ring: square, tone: "cut", style: "detail" },
      { kind: "line", source: a, a: square[0] as never, b: square[1] as never, style: "detail" },
      { kind: "fill", source: b, ring: square, tone: "room", style: "detail" },
    ];
    const buffers = toFillBuffers({
      primitives,
      selected: new Set([a]),
      origin: { x: 5, y: 5 },
      inks: { base: { style: drawingStyle("technical"), unit: 50 } },
    });
    expect(buffers.positions).toHaveLength(2 * 2 * 3 * 3);
    expect(buffers.positions[0]).toBeLessThanOrEqual(5);
    expect(buffers.positions[2]).toBe(-1);
    // The room comes first, untinted.
    expect(Array.from(buffers.colors.slice(0, 3))).toEqual(
      DEFAULT_FILL_THEME.room.map(Math.fround),
    );
    expect(buffers.colors[buffers.colors.length - 1]).toBeGreaterThan(DEFAULT_FILL_THEME.cut[2]);
  });

  it("inks each source with its own style, holes left open", () => {
    const hole = square.map((p) => ({ x: 2 + p.x / 2, y: 2 + p.y / 2 }));
    const primitives: DrawingPrimitive[] = [
      { kind: "fill", source: a, ring: square, holes: [hole], tone: "cut", style: "detail" },
      { kind: "fill", source: b, ring: square, tone: "cut", style: "detail" },
    ];
    const buffers = toFillBuffers({
      primitives,
      selected: new Set(),
      origin: { x: 0, y: 0 },
      inks: {
        base: { style: drawingStyle("presentation"), unit: 1 },
        bySource: new Map([[b, { style: drawingStyle("soft"), unit: 1 }]]),
      },
    });
    expect(buffers.colors).toHaveLength((8 + 2) * 9);
    expect([buffers.colors[0], buffers.colors.at(-1)]).toEqual([0, 1]);
  });
});

describe("lines with a width", () => {
  it("draws the named lines as wide on the drawing as on paper", () => {
    const quad = strokeQuad({ x: 0, y: 0 }, { x: 100, y: 0 }, 10);
    expect(quad).toHaveLength(6);
    expect(Math.max(...quad.map((p) => p.y)) - Math.min(...quad.map((p) => p.y))).toBe(20);
    expect(strokeQuad({ x: 1, y: 1 }, { x: 1, y: 1 }, 10)).toEqual([]);
    const line = (style: "ground" | "detail"): DrawingPrimitive => ({
      kind: "line",
      source: a,
      a: { x: 0, y: 0 },
      b: { x: 100, y: 0 },
      style,
    });
    const strokes = toStrokeBuffers({
      primitives: [line("ground"), line("detail")],
      selected: new Set(),
      origin: { x: 0, y: 0 },
      inks: { base: { style: drawingStyle("presentation"), unit: 50 } },
    });
    // 0.8 mm at 1:50 is 40 mm of drawing; the plain line has no width of its own.
    expect(strokes.positions).toHaveLength(6 * 3);
    expect(Math.max(...strokes.positions)).toBe(120);
  });

  it("edges a selected line in white where the ink is a blue like the selection's", () => {
    const line: DrawingPrimitive = {
      kind: "line",
      source: a,
      a: { x: 0, y: 0 },
      b: { x: 100, y: 0 },
      style: "detail",
    };
    const inBlue = (color: string) =>
      toStrokeBuffers({
        primitives: [line],
        selected: new Set([a]),
        origin: { x: 0, y: 0 },
        inks: { base: { style: drawingStyle("monochrome", { color, fill: 0 }), unit: 50 } },
      }).positions.length;
    expect(inBlue("#173289")).toBe(2 * 6 * 3);
    expect(inBlue("#b57b93")).toBe(0);
  });
});
