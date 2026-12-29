/**
 * Turns primitives into flat vertex arrays for the GPU.
 *
 * Precision note: GPUs use 32-bit floats (about 7 significant digits). A point 10 km from the
 * origin in mm (1e7) would lose sub-millimetre detail, so every coordinate is stored relative
 * to `origin` (the viewport center), where numbers stay small. The camera does the same.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import { segmentCount, segmentsOf, type DrawingPrimitive, type Rgb } from "@grafita/views";
import { inkOf, type Inks } from "../theme/drawing-style.ts";
import { styleColor, type DrawingTheme } from "../theme/theme-colors.ts";

export type { Rgb };

/**
 * Preview primitives with this source are the element under the cursor, drawn in the hover
 * colour; the rest of the preview is a tool's rubber band.
 */
export const HOVER_SOURCE = "hover" as ElementId;

/** Preview primitives with this source take the selection's colour: a selected floor's outline. */
export const SELECTED_SOURCE = "selected" as ElementId;

export interface LineBuffers {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
}

export interface BufferInput {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
  readonly origin: Vec2;
  readonly inks: Inks;
}

const previewColor = (theme: DrawingTheme, source: ElementId): Rgb => {
  if (source === HOVER_SOURCE) return theme.hover;
  return source === SELECTED_SOURCE ? theme.selected : theme.preview;
};

const colorOf = (input: BufferInput, primitive: DrawingPrimitive, isPreview: boolean): Rgb => {
  const theme = inkOf(input.inks, primitive.source).style.lines;
  if (isPreview) return previewColor(theme, primitive.source);
  // A selected floor shows its outline and a light tone; its joints stay as they are (M10.4).
  if (primitive.style !== "floor" && input.selected.has(primitive.source)) return theme.selected;
  return styleColor(theme, primitive.style);
};

export const toLineBuffers = (input: BufferInput): LineBuffers => {
  // Lines under a joined contour show only while their element is selected.
  const shown = input.primitives.filter(
    (p) => p.style !== "covered" || input.selected.has(p.source),
  );
  const all = [...shown, ...input.preview];
  let count = 0;
  for (const primitive of all) count += segmentCount(primitive);
  const positions = new Float32Array(count * 6);
  const colors = new Float32Array(count * 6);
  const { origin } = input;
  let o = 0;
  const write = (a: Vec2, b: Vec2, [r, g, bl]: Rgb): void => {
    // z stays 0 (Float32Array starts zeroed). Direct writes: this runs for every segment.
    positions[o] = a.x - origin.x;
    positions[o + 1] = a.y - origin.y;
    positions[o + 3] = b.x - origin.x;
    positions[o + 4] = b.y - origin.y;
    colors[o] = r;
    colors[o + 1] = g;
    colors[o + 2] = bl;
    colors[o + 3] = r;
    colors[o + 4] = g;
    colors[o + 5] = bl;
    o += 6;
  };
  all.forEach((primitive, index) => {
    const color = colorOf(input, primitive, index >= shown.length);
    if (primitive.kind === "line" && primitive.style !== "axis")
      write(primitive.a, primitive.b, color);
    else for (const [a, b] of segmentsOf(primitive)) write(a, b, color);
  });
  return { positions, colors };
};
