import { vec2, type ElementId } from "@grafita/core";
import type { LinePrimitive } from "@grafita/views";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { HOVER_SOURCE, toLineBuffers } from "./buffers/line-buffers.ts";
import { DEFAULT_DRAWING_THEME } from "./theme/theme-colors.ts";
import { drawingStyle } from "./theme/drawing-styles.ts";
import { chooseOrigin, REBASE_DISTANCE_MM } from "./buffers/origin.ts";
import {
  panBy,
  resize,
  screenToWorld,
  worldToScreen,
  zoomAt,
  ZOOM_LIMITS,
  type Viewport,
} from "./viewport/viewport.ts";

const view: Viewport = { center: vec2(1000, 2000), mmPerPixel: 2, width: 800, height: 600 };
const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a));

describe("viewport", () => {
  it("maps the canvas center to the plan center with y flipped", () => {
    expect(screenToWorld(view, vec2(400, 300))).toEqual(vec2(1000, 2000));
    expect(screenToWorld(view, vec2(410, 290))).toEqual(vec2(1020, 2020));
  });

  it("round-trips screen and world points (property)", async () => {
    const coordinate = fc.double({ min: -1e5, max: 1e5, noNaN: true });
    await fc.assert(
      fc.property(coordinate, coordinate, (x, y) => {
        const back = screenToWorld(view, worldToScreen(view, vec2(x, y)));
        expect(close(back.x, x) && close(back.y, y)).toBe(true);
      }),
    );
  });

  it("keeps the point under the cursor still while zooming (property)", async () => {
    const px = fc.double({ min: 0, max: 800, noNaN: true });
    const factor = fc.double({ min: 0.2, max: 5, noNaN: true });
    await fc.assert(
      fc.property(px, px, factor, (sx, sy, k) => {
        const before = screenToWorld(view, vec2(sx, sy));
        const after = screenToWorld(zoomAt(view, vec2(sx, sy), k), vec2(sx, sy));
        expect(close(after.x, before.x) && close(after.y, before.y)).toBe(true);
      }),
    );
  });

  it("clamps zoom and pans with the cursor", () => {
    expect(zoomAt(view, vec2(0, 0), 1e9).mmPerPixel).toBe(ZOOM_LIMITS.min);
    expect(zoomAt(view, vec2(0, 0), 1e-9).mmPerPixel).toBe(ZOOM_LIMITS.max);
    expect(panBy(view, 10, 5).center).toEqual(vec2(980, 2010));
    expect(resize(view, 100, 50)).toMatchObject({ width: 100, height: 50 });
  });
});

describe("line buffers", () => {
  const line = (n: number, x: number): LinePrimitive => ({
    kind: "line",
    source: `id-${String(n)}` as ElementId,
    a: vec2(x, 0),
    b: vec2(x, 100),
    style: "detail",
  });

  it("stores vertices relative to the origin and colours selection and preview", () => {
    const buffers = toLineBuffers({
      primitives: [line(1, 10_000_000), line(2, 10_000_050)],
      selected: new Set([`id-2` as ElementId]),
      preview: [line(3, 10_000_100), { ...line(4, 10_000_150), source: HOVER_SOURCE }],
      origin: vec2(10_000_000, 0),
      inks: { base: { style: drawingStyle("technical"), unit: 50 } },
    });
    expect([...buffers.positions.slice(0, 6)]).toEqual([0, 0, 0, 0, 100, 0]);
    expect(buffers.positions[6]).toBe(50);
    expect(buffers.positions[12]).toBe(100);
    const rgb = (i: number) => [...buffers.colors.slice(i * 6, i * 6 + 3)].map((c) => c.toFixed(3));
    const hex = (c: readonly number[]) => c.map((v) => v.toFixed(3));
    expect(rgb(0)).toEqual(hex(DEFAULT_DRAWING_THEME.line));
    expect(rgb(1)).toEqual(hex(DEFAULT_DRAWING_THEME.selected));
    expect(rgb(2)).toEqual(hex(DEFAULT_DRAWING_THEME.preview));
    expect(rgb(3)).toEqual(hex(DEFAULT_DRAWING_THEME.hover));
  });
});

describe("buffer origin", () => {
  it("keeps the origin while panning nearby and rebases when far", () => {
    const first = chooseOrigin(undefined, vec2(1234.6, -10.2));
    expect(first).toEqual(vec2(1235, -10));
    expect(chooseOrigin(first, vec2(5000, 7000))).toBe(first);
    expect(chooseOrigin(first, vec2(REBASE_DISTANCE_MM * 2, 0))).toEqual(
      vec2(REBASE_DISTANCE_MM * 2, 0),
    );
  });
});
