/**
 * The tones of the Monocromático style (M10.28, ADR-075): one colour mixed with white. The
 * share of colour of each use runs between two columns, light faces (the blue reference, where
 * the line leads) and full faces (the pink one, where the face does). The 2D and the 3D engines
 * read the same tones.
 */
import { DEFAULT_INK, type Model, type MonochromeInk, type View } from "@grafita/core";
import { mix, parseHex, readableOnWhite, rgb, type Rgb } from "./colours.ts";

const WHITE: Rgb = [1, 1, 1];

/** Lines and texts keep at least this contrast on white paper. */
export const MIN_LINE_CONTRAST = 3;

/** Share of colour with light and with full faces. */
const SHARES = {
  floor: [0.1, 0.24],
  lit: [0.2, 0.62],
  shade: [0.55, 0.77],
} as const;

export interface MonochromeTones {
  readonly base: Rgb;
  /** The base, darkened when it would not read on white. */
  readonly line: Rgb;
  /** Tops and floors, faces in the light, faces in the shade. */
  readonly floor: Rgb;
  readonly lit: Rgb;
  readonly shade: Rgb;
}

export const monochromeTones = (ink: MonochromeInk): MonochromeTones => {
  const base = parseHex(ink.color) ?? rgb(0x173289);
  const tone = ([light, full]: readonly [number, number]): Rgb =>
    mix(WHITE, base, light + (full - light) * ink.fill);
  return {
    base,
    line: readableOnWhite(base, MIN_LINE_CONTRAST),
    floor: tone(SHARES.floor),
    lit: tone(SHARES.lit),
    shade: tone(SHARES.shade),
  };
};

/** The ink a view draws with: its own, the project's, or the default blue. */
export const inkOfView = (model: Model, view: View | undefined): MonochromeInk =>
  view?.ink ?? model.project.ink ?? DEFAULT_INK;
