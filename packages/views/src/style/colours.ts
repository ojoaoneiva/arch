/** Colour arithmetic of the drawing styles, on sRGB components from 0 to 1 (as on screen). */

/** sRGB components from 0 to 1. */
export type Rgb = readonly [number, number, number];

/** 0xf0ece0 → its components. */
export const rgb = (hex: number): Rgb => [
  ((hex >> 16) & 0xff) / 255,
  ((hex >> 8) & 0xff) / 255,
  (hex & 0xff) / 255,
];

/** "#173289" → its components; undefined when it is not six hexadecimal digits. */
export const parseHex = (text: string): Rgb | undefined =>
  /^#[0-9a-f]{6}$/iu.test(text) ? rgb(Number.parseInt(text.slice(1), 16)) : undefined;

export const toHex = (color: Rgb): number => {
  const [r, g, b] = color.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255)) as [
    number,
    number,
    number,
  ];
  return r * 65536 + g * 256 + b;
};

export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Relative luminance: how light the colour looks, 0 to 1. */
export const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** Contrast ratio against white paper: 1 (white) to 21 (black). */
export const contrastOnWhite = (color: Rgb): number => 1.05 / (luminance(color) + 0.05);

const BLACK: Rgb = [0, 0, 0];

/** The colour darkened, keeping its hue, until it reads on white at `ratio` or better. */
export const readableOnWhite = (color: Rgb, ratio: number): Rgb => {
  for (let step = 0; step <= 100; step += 1) {
    const candidate = mix(color, BLACK, step / 100);
    if (contrastOnWhite(candidate) >= ratio) return candidate;
  }
  return BLACK;
};
