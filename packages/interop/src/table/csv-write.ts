/**
 * CSV of a schedule (M5.3, RFC 4180): fields with the separator, quotes or line breaks are
 * quoted, quotes doubled, lines end in CRLF. Where the decimal mark is a comma (pt-BR, es) the
 * separator is a semicolon, as spreadsheets in those locales expect. A UTF-8 byte order mark
 * lets them read accents.
 */
import { inertText, type Table, type TableCell } from "./table-types.ts";

export interface CsvFormat {
  readonly decimal: "," | ".";
}

const field = (cell: TableCell, separator: string, decimal: string): string => {
  if (typeof cell === "number")
    return Number.isFinite(cell) ? String(cell).replace(".", decimal) : "";
  const text = inertText(cell);
  return /["\r\n]/.test(text) || text.includes(separator)
    ? `"${text.replaceAll('"', '""')}"`
    : text;
};

export const writeCsv = (table: Table, format: CsvFormat): string => {
  const separator = format.decimal === "," ? ";" : ",";
  const lines = [table.header, ...table.rows].map((row) =>
    row.map((cell) => field(cell, separator, format.decimal)).join(separator),
  );
  return `\uFEFF${lines.join("\r\n")}\r\n`;
};
