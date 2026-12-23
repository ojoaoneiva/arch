import type { Schedule } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { scheduleTable, shownSchedule } from "./schedule-table.ts";

const t = (key: string): string => `«${key}»`;
const schedule: Schedule = {
  id: "areaSchedule",
  columns: ["schedule.column.room", "schedule.column.area"],
  rows: [
    ["Sala", 18.5],
    [{ key: "schedule.total" }, 18.5],
  ],
};

describe("schedule table", () => {
  it("translates the title, header and keyed cells, keeping numbers", () => {
    const table = scheduleTable(schedule, t);
    expect(table.name).toBe("«toolbar.areaSchedule»");
    expect(table.header).toEqual(["«schedule.column.room»", "«schedule.column.area»"]);
    expect(table.rows[1]).toEqual(["«schedule.total»", 18.5]);
  });

  it("prints numbers with the locale's mark and marks them numeric", () => {
    const shown = shownSchedule(scheduleTable(schedule, t), (v) => String(v).replace(".", ","));
    expect(shown.rows[0]).toEqual([
      { text: "Sala", numeric: false },
      { text: "18,5", numeric: true },
    ]);
  });
});
