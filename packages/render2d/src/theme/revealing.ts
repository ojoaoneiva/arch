/**
 * The inks while a view shows what it hides (M11.5): the hidden elements in one strong colour,
 * everything else mixed with the paper until it is only a guide.
 */
import type { ElementId } from "@grafita/core";
import { mix, rgb, type Rgb } from "@grafita/views";
import type { DrawingStyle, Ink, Inks, PlantPalette } from "./drawing-style.ts";

export const REVEALED: Rgb = rgb(0xc2267a);
const PAPER: Rgb = [1, 1, 1];
/** How much of its colour the rest keeps. */
const REST = 0.28;

const mapped = <T extends object>(colors: T, change: (color: Rgb) => Rgb): T =>
  Object.fromEntries(
    Object.entries(colors).map(([key, value]) => [
      key,
      Array.isArray(value) ? change(value as unknown as Rgb) : (value as unknown),
    ]),
  ) as T;

const recoloured = (
  style: DrawingStyle,
  line: (color: Rgb) => Rgb,
  fill: (color: Rgb) => Rgb,
): DrawingStyle => {
  const { plants } = style;
  const steps = (family: PlantPalette["cool"]) => family.map(fill) as unknown as typeof family;
  return {
    ...style,
    lines: mapped(style.lines, line),
    fills: mapped(style.fills, fill),
    ...(plants === undefined
      ? {}
      : {
          plants: {
            cool: steps(plants.cool),
            olive: steps(plants.olive),
            bark: steps(plants.bark),
            flower: steps(plants.flower),
          },
        }),
  };
};

const faint = ({ style, unit }: Ink): Ink => {
  const paper = style.background ?? PAPER;
  const fade = (color: Rgb): Rgb => mix(paper, color, REST);
  return { style: recoloured(style, fade, fade), unit };
};

const strong = ({ style, unit }: Ink): Ink => ({
  style: recoloured(
    style,
    () => REVEALED,
    () => mix(PAPER, REVEALED, 0.25),
  ),
  unit,
});

export const revealingInks = ({ base }: Inks, hidden: ReadonlySet<ElementId>): Inks => {
  const accent = strong(base);
  return { base: faint(base), bySource: new Map([...hidden].map((id) => [id, accent])) };
};
