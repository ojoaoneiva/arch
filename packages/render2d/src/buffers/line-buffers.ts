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

export type { Rgb };

/** Drawing colours are configurable and independent of the interface accent (doc 08). */
export interface DrawingTheme {
  readonly line: Rgb;
  readonly selected: Rgb;
  /** What Selecionar would pick under the cursor (M5B). */
  readonly hover: Rgb;
  readonly preview: Rgb;
  /** What a renovation removes (M2.9). */
  readonly demolished: Rgb;
  /** What a section or elevation sees beyond its line (M3.1). */
  readonly beyond: Rgb;
  /** Red annotation: tags, callouts, 220 V points (M3.4, M3.8). */
  readonly note: Rgb;
  /** Blue: 127 V points and lighting (M3.8). */
  readonly electrical: Rgb;
  /** The pens of the drawing standard (M5B.8): doors and windows, furniture, floor patterns. */
  readonly opening: Rgb;
  readonly object: Rgb;
  readonly floor: Rgb;
  /** M10.24: what a style draws unlike its plain lines; `line` when absent. */
  readonly text?: Rgb;
  readonly outline?: Rgb;
  readonly ground?: Rgb;
  readonly swing?: Rgb;
  readonly distant?: Rgb;
  readonly below?: Rgb;
  readonly plant?: Rgb;
  readonly person?: Rgb;
}

export const DEFAULT_DRAWING_THEME: DrawingTheme = {
  line: [0.11, 0.137, 0.133],
  selected: [0.227, 0.435, 0.69],
  hover: [0.47, 0.64, 0.86],
  preview: [0.624, 0.165, 0.18],
  demolished: [0.82, 0.58, 0.12],
  beyond: [0.45, 0.47, 0.46],
  note: [0.75, 0.15, 0.11],
  electrical: [0.11, 0.31, 0.72],
  opening: [0.486, 0.486, 0.486],
  object: [0.604, 0.604, 0.604],
  floor: [0.894, 0.894, 0.894],
};

const STYLE_COLOR: Partial<Record<DrawingPrimitive["style"], keyof DrawingTheme>> = {
  demolished: "demolished",
  beyond: "beyond",
  note: "note",
  electrical: "electrical",
  opening: "opening",
  object: "object",
  floor: "floor",
  outline: "outline",
  ground: "ground",
  swing: "swing",
  distant: "distant",
  below: "below",
  plant: "plant",
  person: "person",
};

/** The colour a style is drawn in, before selection and preview. */
export const styleColor = (theme: DrawingTheme, style: DrawingPrimitive["style"]): Rgb =>
  theme[STYLE_COLOR[style] ?? "line"] ?? theme.line;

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
