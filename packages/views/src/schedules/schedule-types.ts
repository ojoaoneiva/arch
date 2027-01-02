/**
 * Schedules (tabelas, M5.3): rows read from the model, recomputed whenever it changes, never
 * stored. Text that needs the interface language travels as a key; numbers stay numbers (in
 * metres, square metres or cubic metres, rounded to centimetres) so a spreadsheet can sum them.
 */
import type { LevelId, Model } from "@grafita/core";

/** The toolbar command of each schedule, also its title key (`toolbar.<id>`). */
export const SCHEDULE_IDS = [
  "areaSchedule",
  "openingSchedule",
  "finishSchedule",
  "quantities",
  "lotSheet",
  "projectCheck",
] as const;
export type ScheduleId = (typeof SCHEDULE_IDS)[number];

export type ScheduleCell = number | string | { readonly key: string };

export interface Schedule {
  readonly id: ScheduleId;
  /** Header keys (`schedule.column.<name>`). */
  readonly columns: readonly string[];
  readonly rows: readonly (readonly ScheduleCell[])[];
}

export const column = (name: string): string => `schedule.column.${name}`;
export const label = (key: string): ScheduleCell => ({ key });

/** Rounded to two decimals: centimetres in metres, or 0,01 m². */
export const round2 = (value: number): number => Math.round(value * 100) / 100;

export const levelName = (model: Model, id: LevelId): string => model.levels.get(id)?.name ?? "";

export const levelOrder = (model: Model, id: LevelId): number =>
  Number(model.levels.get(id)?.elevation ?? 0);

export const perimeter = (ring: readonly { readonly x: number; readonly y: number }[]): number =>
  ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length] ?? a;
    return sum + Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);

/** A quantity: its label's key, how much and in what. */
export type Row = readonly [key: string, value: number, unit: string];
