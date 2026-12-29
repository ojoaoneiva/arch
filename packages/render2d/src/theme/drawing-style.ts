/**
 * A drawing style whole (M10.24, ADR-073): paper, lines, texts, fills and thicknesses. The
 * screen, the sheets and the PDF read the same object, so a view prints as it shows.
 */
import type { ElementId } from "@grafita/core";
import type { DrawingPrimitive, FillPrimitive, LineStyle, PlantFamily } from "@grafita/views";
import type { FillTheme } from "../buffers/fill-buffers.ts";
import { styleColor, type DrawingTheme, type Rgb } from "../buffers/line-buffers.ts";

/** The four tones of each family of plants, from the darkest to the lightest (M10.26). */
export type PlantPalette = Readonly<Record<PlantFamily, readonly [Rgb, Rgb, Rgb, Rgb]>>;

export interface DrawingStyle {
  /** Undefined: the application's canvas on screen and bare paper in print. */
  readonly background: Rgb | undefined;
  readonly lines: DrawingTheme;
  readonly fills: FillTheme;
  readonly plants?: PlantPalette | undefined;
  /**
   * Thickness on paper, in millimetres, of the lines a style draws heavier or finer than the
   * pens of the scale; on screen a named line is drawn at that same width.
   */
  readonly widths: Readonly<Partial<Record<LineStyle, number>>>;
  /** A white edge around selected lines, where the ink resembles the selection's blue. */
  readonly halo?: true;
}

/** A style at a scale: `unit` is how many drawing millimetres make one on paper. */
export interface Ink {
  readonly style: DrawingStyle;
  readonly unit: number;
}

/** The ink of a drawing; on a sheet each viewport's view brings its own. */
export interface Inks {
  readonly base: Ink;
  readonly bySource?: ReadonlyMap<ElementId, Ink> | undefined;
}

export const inkOf = (inks: Inks, source: ElementId): Ink =>
  inks.bySource?.get(source) ?? inks.base;

export const fillColor = (style: DrawingStyle, fill: FillPrimitive): Rgb => {
  const { shade } = fill;
  return shade === undefined || style.plants === undefined
    ? style.fills[fill.tone]
    : style.plants[shade.family][shade.step];
};

/** The colour a primitive is drawn in, before selection and preview. */
export const primitiveColor = (style: DrawingStyle, p: DrawingPrimitive): Rgb => {
  if (p.kind === "fill") return fillColor(style, p);
  if (p.kind === "text" && p.style !== "note" && p.style !== "electrical")
    return style.lines.text ?? styleColor(style.lines, p.style);
  return styleColor(style.lines, p.style);
};
