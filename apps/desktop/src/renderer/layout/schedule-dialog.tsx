/** A schedule over the editor (M5.3): the table, and buttons to save it as CSV or XLSX. */
import { useEffect, type JSX } from "react";
import type { ShownSchedule } from "../editor/bim/schedule-table.ts";
import { useTranslate } from "../i18n/i18n-context.tsx";

export interface ScheduleDialogProps {
  readonly schedule: ShownSchedule;
  readonly status?: string | undefined;
  readonly onExport: (format: "csv" | "xlsx") => void;
  readonly onClose: () => void;
}

const useEscape = (onClose: () => void): void => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
};

const Rows = ({ schedule }: { readonly schedule: ShownSchedule }): JSX.Element => {
  const t = useTranslate();
  if (schedule.rows.length === 0)
    return (
      <p className="app-schedule-empty" role="status">
        {t("schedule.empty")}
      </p>
    );
  return (
    <table className="app-schedule-table">
      <thead>
        <tr>
          {schedule.header.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {schedule.rows.map((row, r) => (
          <tr key={String(r)}>
            {row.map((cell, c) => (
              <td data-numeric={cell.numeric} key={String(c)}>
                {cell.text}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export const ScheduleDialog = (props: ScheduleDialogProps): JSX.Element => {
  const t = useTranslate();
  useEscape(props.onClose);
  return (
    <div className="app-schedule-backdrop">
      <section
        aria-label={props.schedule.title}
        aria-modal="true"
        className="app-schedule"
        role="dialog"
      >
        <header className="app-schedule-header">
          <h2>{props.schedule.title}</h2>
          <button aria-label={t("schedule.close")} onClick={props.onClose} type="button">
            ×
          </button>
        </header>
        <div className="app-schedule-body">
          <Rows schedule={props.schedule} />
        </div>
        <footer className="app-schedule-footer">
          <span role="status">{props.status ?? ""}</span>
          <button
            onClick={() => {
              props.onExport("csv");
            }}
            type="button"
          >
            {t("schedule.exportCsv")}
          </button>
          <button
            onClick={() => {
              props.onExport("xlsx");
            }}
            type="button"
          >
            {t("schedule.exportXlsx")}
          </button>
        </footer>
      </section>
    </div>
  );
};
