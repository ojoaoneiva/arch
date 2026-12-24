/**
 * The model project's annotations (design "Planta baixa · padrão de desenho", items 5 to 7):
 * - dimensions in chains on the four sides: the partials between axes near the plan, the total
 *   outside them; values in metres with two decimals;
 * - the unit labels (APT 01, APT 02) at each entrance;
 * - the title in bold capitals at the bottom left, the scale bar under it and the north arrow
 *   at the top left.
 * Sizes are paper millimetres × 50 (the plan is drawn for 1:50); a text's height is its font
 * size, about 1.4 times its capitals. Positions were measured on the reference board (M5C.12).
 */
import { DEFAULT_SCALE_MARKS } from "@grafita/core";
import { AXES_X, AXES_Y, DEPTH, WIDTH } from "./model-plan.ts";

export interface Annotation {
  readonly kind: string;
  readonly props: object;
}

const TEXT = 150;
const PARTIAL = 920;
const TOTAL = 1260;
const p = (x: number, y: number) => ({ x, y });

const dimension = (points: readonly { x: number; y: number }[], offset: number): Annotation => ({
  kind: "dimension",
  props: { points, offset, textHeight: TEXT },
});

const text = (x: number, y: number, value: string, height: number): Annotation => ({
  kind: "text",
  props: { position: p(x, y), text: value, height, rotation: 0, bold: true },
});

/** Partial and total chains on each side; each runs so that its left normal points out. */
const chains = (): Annotation[] => {
  const xs = AXES_X.map(([, x]) => x);
  const ys = AXES_Y.map(([, y]) => y).sort((a, b) => a - b);
  const sides = [
    xs.map((x) => p(x, DEPTH)),
    [...xs].reverse().map((x) => p(x, 0)),
    ys.map((y) => p(0, y)),
    [...ys].reverse().map((y) => p(WIDTH, y)),
  ];
  // The left side runs up (its left normal is −x), the right side down (+x).
  return sides.flatMap((points) => {
    const ends = [points[0], points.at(-1)].filter((q) => q !== undefined);
    return [dimension(points, PARTIAL), dimension(ends, TOTAL)];
  });
};

export const modelAnnotations = (title: string): Annotation[] => [
  ...chains(),
  text(6326, 4592, "APT 01", 215),
  text(9939, 4592, "APT 02", 215),
  text(-120, -2581, title.toLocaleUpperCase(), 320),
  { kind: "scale-bar", props: { position: p(-120, -2760), marks: DEFAULT_SCALE_MARKS } },
  { kind: "north-arrow", props: { position: p(-1653, DEPTH + 1800) } },
];
