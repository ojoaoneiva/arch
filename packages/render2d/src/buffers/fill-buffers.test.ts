import { describe, expect, it } from "vitest";
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";
import { DEFAULT_FILL_THEME, toFillBuffers } from "./fill-buffers.ts";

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
      fills: DEFAULT_FILL_THEME,
      selection: [0, 0, 1],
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
});
