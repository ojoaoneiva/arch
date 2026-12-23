/** A schedule ready to be written as a spreadsheet: already translated, one header row. */
export type TableCell = string | number;

export interface Table {
  /** The sheet name (cut to Excel's 31 characters, forbidden characters dropped). */
  readonly name: string;
  readonly header: readonly string[];
  readonly rows: readonly (readonly TableCell[])[];
}

/**
 * A text cell a spreadsheet would run as a formula (=, +, -, @, tab, carriage return) is written
 * with a leading apostrophe, so a room called "=HYPERLINK(...)" stays text (CSV injection).
 */
export const inertText = (text: string): string => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);
