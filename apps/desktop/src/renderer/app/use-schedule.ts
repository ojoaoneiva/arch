/**
 * The open schedule (M5.3), interface state: which one, read from the model when it opens, and
 * the outcome of the last export. Files are written by the platform after the user picks where.
 */
import { formatNumber } from "@grafita/i18n";
import { writeCsv, writeXlsx } from "@grafita/interop";
import { buildSchedule, SCHEDULE_IDS, type ScheduleId } from "@grafita/views";
import type { PlatformServices } from "@grafita/core";
import { useCallback, useMemo, useState } from "react";
import type { EditorSession } from "../editor/editor-session.ts";
import type { ActiveTool } from "./use-active-tool.ts";
import { scheduleTable, shownSchedule, type ShownSchedule } from "../editor/bim/schedule-table.ts";
import type { Translate } from "../i18n/i18n-context.tsx";

export interface OpenSchedule {
  readonly shown: ShownSchedule | undefined;
  readonly status: string | undefined;
  /** Opens the schedule of a toolbar command; false when the command is not a schedule. */
  readonly open: (commandId: string) => boolean;
  readonly close: () => void;
  readonly exportAs: (format: "csv" | "xlsx") => void;
}

const isSchedule = (id: string): id is ScheduleId =>
  (SCHEDULE_IDS as readonly string[]).includes(id);

export const useSchedule = (
  platform: PlatformServices,
  session: EditorSession | undefined,
  t: Translate,
): OpenSchedule => {
  const [id, setId] = useState<ScheduleId | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const locale = t("app.locale");
  const table = useMemo(
    () =>
      id === undefined || session === undefined
        ? undefined
        : scheduleTable(buildSchedule(session.document.model(), id), t),
    [id, session, t],
  );
  const open = useCallback((commandId: string): boolean => {
    if (!isSchedule(commandId)) return false;
    setStatus(undefined);
    setId(commandId);
    return true;
  }, []);
  const close = useCallback(() => {
    setId(undefined);
  }, []);
  const exportAs = useCallback(
    (format: "csv" | "xlsx") => {
      if (table === undefined) return;
      const decimal = formatNumber(1.5, locale).includes(",") ? "," : ".";
      const data = format === "csv" ? writeCsv(table, { decimal }) : writeXlsx(table);
      void platform.exchange.exportFile(format, data).then((result) => {
        if (result.ok) setStatus(t("exchange.exported"));
        else if (result.error.code !== "cancelled") setStatus(t("exchange.failedExport"));
      });
    },
    [locale, platform, t, table],
  );
  const decimal = useCallback(
    (value: number) => formatNumber(value, locale, { maximumFractionDigits: 2 }),
    [locale],
  );
  const shown = useMemo(
    () => (table === undefined ? undefined : shownSchedule(table, decimal)),
    [table, decimal],
  );
  return { shown, status, open, close, exportAs };
};

/** The active tool, except that a schedule command opens its schedule instead of a tool. */
export const withSchedules = (tool: ActiveTool, schedule: OpenSchedule): ActiveTool => ({
  ...tool,
  activate: (command) => {
    if (!schedule.open(command.id)) tool.activate(command);
  },
});
