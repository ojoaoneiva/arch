/** Every schedule by its toolbar command (M5.3). */
import type { Model } from "@grafita/core";
import { areaSchedule, finishSchedule, openingSchedule } from "./area-schedules.ts";
import { lotSheet, quantities } from "./quantities.ts";
import type { Schedule, ScheduleId } from "./schedule-types.ts";

const BUILDERS: Readonly<Record<ScheduleId, (model: Model) => Schedule>> = {
  areaSchedule,
  openingSchedule,
  finishSchedule,
  quantities,
  lotSheet,
};

export const buildSchedule = (model: Model, id: ScheduleId): Schedule => BUILDERS[id](model);
