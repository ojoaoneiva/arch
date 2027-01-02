/**
 * The colours a drawing style is made of (M10.24): one for each kind of line and of fill, with
 * the drawing standard's as the default.
 */
import type { DrawingPrimitive, FillTone, Rgb } from "@grafita/views";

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
  // The marks and grounds that were drawn as cut until the styles told them apart (M10.24).
  ink: [0.286, 0.286, 0.286],
  ground: [0.286, 0.286, 0.286],
  fixture: [1, 1, 1],
  built: [0.969, 0.969, 0.969],
  below: [0.969, 0.969, 0.969],
  plant: [0.93, 0.94, 0.93],
  person: [1, 1, 1],
  water: [0.86, 0.92, 0.94],
};
