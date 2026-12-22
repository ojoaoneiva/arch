/**
 * Turns primitives into flat vertex arrays for the GPU.
 *
 * Precision note: GPUs use 32-bit floats (about 7 significant digits). A point 10 km from the
 * origin in mm (1e7) would lose sub-millimetre detail, so every coordinate is stored relative
 * to `origin` (the viewport center), where numbers stay small. The camera does the same.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive } from "@grafita/views";

export type Rgb = readonly [number, number, number];

/** Drawing colours are configurable and independent of the interface accent (doc 08). */
export interface DrawingTheme {
  readonly line: Rgb;
  readonly selected: Rgb;
  readonly preview: Rgb;
}

export const DEFAULT_DRAWING_THEME: DrawingTheme = {
  line: [0.11, 0.137, 0.133],
  selected: [0.227, 0.435, 0.69],
  preview: [0.624, 0.165, 0.18],
};

export interface LineBuffers {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
}

export interface BufferInput {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly preview: readonly DrawingPrimitive[];
  readonly origin: Vec2;
  readonly theme: DrawingTheme;
}

const colorOf = (input: BufferInput, primitive: DrawingPrimitive, isPreview: boolean): Rgb => {
  if (isPreview) return input.theme.preview;
  return input.selected.has(primitive.source) ? input.theme.selected : input.theme.line;
};

export const toLineBuffers = (input: BufferInput): LineBuffers => {
  const all = [...input.primitives, ...input.preview];
  const positions = new Float32Array(all.length * 6);
  const colors = new Float32Array(all.length * 6);
  all.forEach((primitive, index) => {
    // z stays 0 (Float32Array starts zeroed).
    const color = colorOf(input, primitive, index >= input.primitives.length);
    const o = index * 6;
    // Direct writes (no temporary arrays): this loop runs for every segment on screen.
    positions[o] = primitive.a.x - input.origin.x;
    positions[o + 1] = primitive.a.y - input.origin.y;
    positions[o + 3] = primitive.b.x - input.origin.x;
    positions[o + 4] = primitive.b.y - input.origin.y;
    const [r, g, b] = color;
    colors.set([r, g, b, r, g, b], o);
  });
  return { positions, colors };
};
