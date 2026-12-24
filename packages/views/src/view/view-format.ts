/**
 * What views need from the interface language: numbers with the right decimal mark and the few
 * words drawn in plans (ceiling finishes, legend titles). Views stay free of i18n (rule 6): the
 * caller passes these functions.
 */
export interface ViewFormat {
  /** A number with fixed decimals: (1.6, 2) -> "1,60" in pt-BR. */
  readonly decimal: (value: number, digits: number) => string;
  /** Area label of a room, from square metres. */
  readonly area: (squareMetres: number) => string;
  /** A translated word by key ("ceiling.gypsum", "legend.finishes"). */
  readonly text: (key: string) => string;
  /** An ISO date (yyyy-mm-dd) as printed in the title block. */
  readonly date: (iso: string) => string;
  /** A dimension's text from millimetres: "4,25" (metres) or 13' 11 3/8" (M5B.15). */
  readonly length: (mm: number) => string;
}

/** Metres with two decimals and a dot: the neutral dimension text. */
export const metres = (mm: number): string => (mm / 1000).toFixed(2);

/** A neutral format for tests and previews: dot decimals, keys as text. */
export const PLAIN_FORMAT: ViewFormat = {
  decimal: (value, digits) => value.toFixed(digits),
  area: (squareMetres) => `${squareMetres.toFixed(2)} m2`,
  text: (key) => key,
  date: (iso) => iso,
  length: metres,
};

/** Text heights are written for 1:50; other scales grow or shrink them to keep paper size. */
export const BASE_SCALE = 50;
