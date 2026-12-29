/**
 * Fills as triangle vertex arrays for the GPU, relative to `origin` like the lines (see
 * line-buffers.ts for why). Fills sit under the lines; a selected fill takes a tint of the
 * selection colour.
 */
import type { ElementId, Vec2, ViewStyle } from "@grafita/core";
import {
  fillTriangles,
  type DrawingPrimitive,
  type FillPrimitive,
  type FillTone,
} from "@grafita/views";
import type { LineBuffers, Rgb } from "./line-buffers.ts";

export type FillTheme = Readonly<Record<FillTone, Rgb>>;

export const DEFAULT_FILL_THEME: FillTheme = {
  // The drawing standard of the design (board "Planta baixa · padrão de desenho"): walls #494949,
  // rooms #f7f7f7, furniture white (M5B.8).
  cut: [0.286, 0.286, 0.286],
  "cut-light": [0.72, 0.74, 0.73],
  room: [0.969, 0.969, 0.969],
  surface: [0.93, 0.94, 0.93],
  object: [1, 1, 1],
  paper: [1, 1, 1],
  electrical: [0.11, 0.31, 0.72],
  note: [0.75, 0.15, 0.11],
  ceiling: [0.98, 0.95, 0.78],
  // "Fachadas · referência principal" (M5C.13): white walls, glass #ebeff0, grey frames.
  facade: [1, 1, 1],
  glass: [0.922, 0.937, 0.941],
  frame: [0.55, 0.56, 0.56],
};

/**
 * The fills of each view style (M5.5). Technical and executive drawings keep the grey cut;
 * humanized plans warm the rooms (a light wood floor), green the outer surfaces and darken the
 * cut; presentation plans cut the walls in solid black (poché) over pale rooms. Lines keep the
 * drawing theme, so dimensions and notes read the same in every style.
 */
export const FILL_THEMES: Readonly<Record<ViewStyle, FillTheme>> = {
  technical: DEFAULT_FILL_THEME,
  executive: DEFAULT_FILL_THEME,
  humanized: {
    ...DEFAULT_FILL_THEME,
    cut: [0.3, 0.29, 0.27],
    room: [0.93, 0.87, 0.77],
    surface: [0.8, 0.88, 0.76],
    object: [0.97, 0.95, 0.91],
  },
  presentation: {
    ...DEFAULT_FILL_THEME,
    cut: [0.07, 0.07, 0.07],
    "cut-light": [0.35, 0.35, 0.35],
    room: [0.99, 0.98, 0.96],
    surface: [0.95, 0.95, 0.94],
    object: [1, 1, 1],
  },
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
  // An elevation's faces share one rank: their own order, far to near, is kept.
  facade: 1,
  glass: 1,
  frame: 1,
  ceiling: 2,
  object: 3,
  "cut-light": 4,
  cut: 5,
  paper: 6,
  electrical: 7,
  note: 7,
};

/** A selected room covers a lot of paper: it takes a lighter tint than a wall (M10.4). */
const FLOORS: ReadonlySet<FillTone> = new Set(["room", "surface"]);

export const toFillBuffers = (input: FillInput): LineBuffers => {
  const positions: number[] = [];
  const colors: number[] = [];
  const fills = input.primitives.filter((p): p is FillPrimitive => p.kind === "fill");
  fills.sort((a, b) => ORDER[a.tone] - ORDER[b.tone]);
  for (const primitive of fills) {
    const base = input.fills[primitive.tone];
    const color = input.selected.has(primitive.source)
      ? mix(base, input.selection, FLOORS.has(primitive.tone) ? 0.12 : 0.35)
      : base;
    for (const p of fillTriangles(primitive)) {
      positions.push(p.x - input.origin.x, p.y - input.origin.y, -1);
      colors.push(...color);
    }
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
};
