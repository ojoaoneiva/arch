/**
 * Fills as triangle vertex arrays for the GPU, relative to `origin` like the lines (see
 * line-buffers.ts for why). Fills sit under the lines; a selected fill takes a tint of the
 * selection colour.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import {
  fillTriangles,
  type DrawingPrimitive,
  type FillPrimitive,
  type FillTone,
} from "@grafita/views";
import type { LineBuffers, Rgb } from "./line-buffers.ts";

export type FillTheme = Readonly<Record<FillTone, Rgb>>;

export const DEFAULT_FILL_THEME: FillTheme = {
  cut: [0.42, 0.45, 0.44],
  "cut-light": [0.72, 0.74, 0.73],
  room: [0.97, 0.97, 0.96],
  surface: [0.93, 0.94, 0.93],
  object: [0.95, 0.95, 0.95],
  paper: [1, 1, 1],
  electrical: [0.11, 0.31, 0.72],
  note: [0.75, 0.15, 0.11],
  ceiling: [0.98, 0.95, 0.78],
};

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export interface FillInput {
  readonly primitives: readonly DrawingPrimitive[];
  readonly selected: ReadonlySet<ElementId>;
  readonly origin: Vec2;
  readonly fills: FillTheme;
  readonly selection: Rgb;
}

/** Drawing order: rooms and floors first, then objects, then the cut on top. */
const ORDER: Readonly<Record<FillTone, number>> = {
  room: 0,
  surface: 1,
  ceiling: 2,
  object: 3,
  "cut-light": 4,
  cut: 5,
  paper: 6,
  electrical: 7,
  note: 7,
};

export const toFillBuffers = (input: FillInput): LineBuffers => {
  const positions: number[] = [];
  const colors: number[] = [];
  const fills = input.primitives.filter((p): p is FillPrimitive => p.kind === "fill");
  fills.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
  for (const primitive of fills) {
    const base = input.fills[primitive.tone];
    const color = input.selected.has(primitive.source) ? mix(base, input.selection, 0.35) : base;
    for (const p of fillTriangles(primitive)) {
      positions.push(p.x - input.origin.x, p.y - input.origin.y, -1);
      colors.push(...color);
    }
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
};
