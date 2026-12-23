/**
 * A schedule (M5.3) in the interface language: the rows shown in the dialog and the table the
 * CSV and XLSX writers receive. Keys are translated; numbers stay numbers for the spreadsheet
 * and are printed with the locale's decimal mark on screen.
 */
import type { Table } from "@grafita/interop";
import type { Schedule, ScheduleCell } from "@grafita/views";
import type { Translate } from "../../i18n/i18n-context.tsx";

const textOf = (cell: ScheduleCell, t: Translate): string | number =>
  typeof cell === "object" ? t(cell.key) : cell;

export const scheduleTable = (schedule: Schedule, t: Translate): Table => ({
  name: t(`toolbar.${schedule.id}`),
  header: schedule.columns.map((key) => t(key)),
  rows: schedule.rows.map((row) => row.map((cell) => textOf(cell, t))),
});

export interface ShownSchedule {
  readonly title: string;
  readonly header: readonly string[];
  readonly rows: readonly (readonly { readonly text: string; readonly numeric: boolean }[])[];
}

/** What the dialog prints: `decimal` writes a number as the locale does (two decimals at most). */
export const shownSchedule = (table: Table, decimal: (value: number) => string): ShownSchedule => ({
  title: table.name,
  header: table.header,
  rows: table.rows.map((row) =>
    row.map((cell) =>
      typeof cell === "number"
        ? { text: decimal(cell), numeric: true }
        : { text: cell, numeric: false },
    ),
  ),
});
