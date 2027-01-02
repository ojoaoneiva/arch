/**
 * The styles of the 2D views (M5.5; whole themes since M10.24). Technical, executive and
 * humanized keep the lines they had. The others follow the author's references, measured in
 * docs/14 sections 17, 18 and 20 to 22.
 */
import { DEFAULT_INK, type MonochromeInk, type ViewStyle } from "@grafita/core";
import { DEFAULT_FILL_THEME, type FillTheme } from "./theme-colors.ts";
import type { Rgb } from "../buffers/line-buffers.ts";
import { DEFAULT_DRAWING_THEME } from "./theme-colors.ts";
import { rgb } from "@grafita/views";
import type { DrawingStyle, PlantPalette } from "./drawing-style.ts";
import { monochromeStyle } from "./monochrome.ts";

const WHITE: Rgb = [1, 1, 1];
const BLACK: Rgb = [0, 0, 0];

/** Every family in the same four tones: the styles where plants carry no colour of their own. */
const onePalette = (a: number, b: number, c: number, d: number): PlantPalette => {
  const steps = [rgb(a), rgb(b), rgb(c), rgb(d)] as const;
  return { cool: steps, olive: steps, bark: steps, flower: steps };
};

const plain = (fills: FillTheme): DrawingStyle => ({
  background: undefined,
  lines: DEFAULT_DRAWING_THEME,
  fills,
  widths: {},
});

/** One colour for every fill, before the ones a style tells apart. */
const allFills = (color: Rgb): FillTheme => ({
  cut: color,
  "cut-light": color,
  room: color,
  surface: color,
  object: color,
  paper: color,
  electrical: color,
  note: color,
  ceiling: color,
  facade: color,
  glass: color,
  frame: color,
  ink: color,
  ground: color,
  fixture: color,
  built: color,
  below: color,
  plant: color,
  person: color,
  water: color,
});

const TECHNICAL = plain(DEFAULT_FILL_THEME);

/** Humanized plans warm the rooms (a light wood floor), green the outer surfaces, darken the cut. */
const HUMANIZED = plain({
  ...DEFAULT_FILL_THEME,
  cut: [0.3, 0.29, 0.27],
  room: [0.93, 0.87, 0.77],
  surface: [0.8, 0.88, 0.76],
  object: [0.97, 0.95, 0.91],
});

/** Preto e branco (M10.29, ADR-076): white paper, thin black lines, the cut solid black. */
const BLACK_AND_WHITE: DrawingStyle = {
  background: WHITE,
  lines: {
    ...DEFAULT_DRAWING_THEME,
    line: BLACK,
    demolished: rgb(0x8c8c8c),
    beyond: rgb(0x3c3c3c),
    distant: rgb(0xa2a2a2),
    note: BLACK,
    electrical: rgb(0x333333),
    opening: BLACK,
    object: rgb(0xa0a0a0),
    floor: rgb(0xdcdcdc),
    swing: rgb(0x6e6e6e),
    below: rgb(0xc8c8c8),
    plant: rgb(0x2a2a2a),
    person: BLACK,
  },
  fills: {
    ...allFills(WHITE),
    cut: BLACK,
    "cut-light": BLACK,
    electrical: rgb(0x333333),
    note: BLACK,
    ink: BLACK,
    ground: BLACK,
    ceiling: rgb(0xf4f4f4),
  },
  widths: { outline: 0.18, ground: 0.8 },
};

/** Suave (M10.30, ADR-077): what is cut is white over light grey, with one grey contour. */
const SOFT: DrawingStyle = {
  background: rgb(0xedebe9),
  lines: {
    ...DEFAULT_DRAWING_THEME,
    line: rgb(0x8f8f8f),
    text: rgb(0x5f5f5f),
    outline: rgb(0x959595),
    ground: rgb(0x959595),
    demolished: rgb(0xc4c0bb),
    beyond: rgb(0xb4b2b0),
    distant: rgb(0xcfcdcb),
    note: rgb(0x5f5f5f),
    electrical: rgb(0x5f5f5f),
    opening: rgb(0x8f8f8f),
    object: rgb(0xb4b4b4),
    floor: rgb(0xe3e1df),
    swing: rgb(0xe3e1df),
    below: rgb(0xd9d7d5),
    plant: rgb(0xb0b0b0),
    person: rgb(0x9a9a9a),
  },
  fills: {
    ...allFills(rgb(0xf9f9f9)),
    cut: WHITE,
    "cut-light": WHITE,
    room: rgb(0xf0eeed),
    surface: rgb(0xf0eeed),
    built: rgb(0xf0eeed),
    ceiling: rgb(0xf0eeed),
    facade: WHITE,
    paper: WHITE,
    glass: rgb(0xf4f3f2),
    frame: rgb(0xe3e1df),
    ink: rgb(0x5f5f5f),
    note: rgb(0x5f5f5f),
    electrical: rgb(0x5f5f5f),
    ground: rgb(0xdbd8d5),
    below: rgb(0xe9e7e5),
  },
  plants: onePalette(0xeeedeb, 0xf3f2f1, 0xf7f6f5, 0xfafafa),
  widths: { outline: 0.35, opening: 0.18, object: 0.13, ground: 0.5 },
};

/** Sálvia (M10.31, ADR-078): what is built is near white over a grey-green ground. */
const SAGE: DrawingStyle = {
  background: rgb(0xdcddd7),
  lines: {
    ...DEFAULT_DRAWING_THEME,
    line: rgb(0x5b5c57),
    text: rgb(0x121413),
    outline: rgb(0x2e2f2b),
    ground: rgb(0x2e2f2b),
    demolished: rgb(0xb9bab3),
    beyond: rgb(0x979890),
    distant: rgb(0xb9bab3),
    note: rgb(0x121413),
    electrical: rgb(0x5b5c57),
    opening: rgb(0x6e6f69),
    object: rgb(0x979890),
    floor: rgb(0xebeae6),
    swing: rgb(0xcfd0c9),
    below: rgb(0xcbccc5),
    plant: rgb(0x979890),
    person: rgb(0x7c7d76),
  },
  fills: {
    ...allFills(rgb(0xf5f4f0)),
    cut: WHITE,
    "cut-light": WHITE,
    object: rgb(0xcfcdc9),
    fixture: rgb(0xeeede9),
    glass: rgb(0xe3e4df),
    frame: rgb(0xcfcdc9),
    paper: WHITE,
    ink: rgb(0x121413),
    note: rgb(0x121413),
    electrical: rgb(0x5b5c57),
    ground: rgb(0xc6c7c0),
  },
  widths: { outline: 0.25, ground: 0.7, floor: 0.13 },
};

/** Brutalista (M10.22 to M10.24, ADR-073): an engraving in black over cream paper. */
const PAPER = rgb(0xf0ece0);
const INK = rgb(0x141312);
const BRUTALIST: DrawingStyle = {
  background: PAPER,
  lines: {
    ...DEFAULT_DRAWING_THEME,
    line: INK,
    demolished: rgb(0x96938c),
    beyond: INK,
    distant: rgb(0x4a4945),
    note: INK,
    electrical: INK,
    opening: INK,
    object: rgb(0x4a4945),
    floor: rgb(0xc0bdb4),
    swing: rgb(0x96938c),
    below: rgb(0xc0bdb4),
    plant: rgb(0xaaa79e),
    person: INK,
  },
  fills: {
    ...allFills(PAPER),
    cut: INK,
    "cut-light": INK,
    glass: rgb(0x2b2a28),
    electrical: INK,
    note: INK,
    ink: INK,
    ground: INK,
  },
  widths: { outline: 0.25, ground: 1 },
};

/** Jardim (M10.25, ADR-074): white architecture, the greens of the plants the only colour. */
const GARDEN: DrawingStyle = {
  background: WHITE,
  lines: {
    ...DEFAULT_DRAWING_THEME,
    line: rgb(0x555555),
    outline: rgb(0x3c3c3c),
    ground: rgb(0x3c3c3c),
    demolished: rgb(0xbdbdbd),
    beyond: rgb(0x8f8f8f),
    distant: rgb(0xc4c4c4),
    note: rgb(0x555555),
    electrical: rgb(0x555555),
    opening: rgb(0x8f8f8f),
    object: rgb(0xb0b0b0),
    floor: rgb(0xe6e6e6),
    swing: rgb(0xcfcfcf),
    below: rgb(0xd2d2d2),
    plant: rgb(0x5f7350),
    person: rgb(0x8f8f8f),
  },
  fills: {
    ...allFills(WHITE),
    cut: rgb(0xd4d4d4),
    "cut-light": rgb(0xd4d4d4),
    surface: rgb(0xf4f4f4),
    ceiling: rgb(0xf4f4f4),
    glass: rgb(0xf0f3f3),
    ink: rgb(0x555555),
    note: rgb(0x555555),
    electrical: rgb(0x555555),
    ground: rgb(0xe1e7d6),
    below: rgb(0xf7f7f7),
    plant: rgb(0xa8b69a),
    person: rgb(0xb5b5b5),
  },
  plants: {
    cool: [rgb(0x97a48a), rgb(0xa8b69a), rgb(0xbac9a5), rgb(0xcfd6bd)],
    olive: [rgb(0x5a6a48), rgb(0x6e7f55), rgb(0x93a76e), rgb(0xc3cc94)],
    bark: [rgb(0x8c8a80), rgb(0xa5a399), rgb(0xbdbbb2), rgb(0xd4d2ca)],
    flower: [rgb(0xb8483c), rgb(0xcf6350), rgb(0xe0a63f), rgb(0xf0c765)],
  },
  widths: { outline: 0.25, ground: 0.35 },
};

const FIXED: Readonly<Record<Exclude<ViewStyle, "monochrome">, DrawingStyle>> = {
  technical: TECHNICAL,
  executive: TECHNICAL,
  humanized: HUMANIZED,
  presentation: BLACK_AND_WHITE,
  soft: SOFT,
  sage: SAGE,
  brutalist: BRUTALIST,
  garden: GARDEN,
};

/** One object per ink, so an unchanged style is the same object (the renderer reuses buffers). */
const monochrome = new Map<string, DrawingStyle>();

const monochromeOf = (ink: MonochromeInk): DrawingStyle => {
  const key = `${ink.color.toLowerCase()} ${String(ink.fill)}`;
  const known = monochrome.get(key);
  if (known !== undefined) return known;
  const style = monochromeStyle(ink);
  // Dragging the colour picker makes many inks; only the latest ones are worth keeping.
  if (monochrome.size > 50) monochrome.clear();
  monochrome.set(key, style);
  return style;
};

export const drawingStyle = (style: ViewStyle, ink: MonochromeInk = DEFAULT_INK): DrawingStyle =>
  style === "monochrome" ? monochromeOf(ink) : FIXED[style];
