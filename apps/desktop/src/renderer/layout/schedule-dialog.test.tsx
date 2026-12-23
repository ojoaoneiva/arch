// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { ScheduleDialog } from "./schedule-dialog.tsx";

const shown = {
  title: "Quadro de áreas",
  header: ["Ambiente", "Área"],
  rows: [
    [
      { text: "Sala", numeric: false },
      { text: "18,50", numeric: true },
    ],
  ],
};

describe("schedule dialog", () => {
  it("shows the table, exports and closes with Esc", () => {
    const onExport = vi.fn();
    const onClose = vi.fn();
    render(
      <TranslateProvider translate={(key) => key}>
        <ScheduleDialog onClose={onClose} onExport={onExport} schedule={shown} status="ok" />
      </TranslateProvider>,
    );
    expect(screen.getByRole("dialog", { name: "Quadro de áreas" })).toBeTruthy();
    expect(screen.getByText("18,50").getAttribute("data-numeric")).toBe("true");
    fireEvent.click(screen.getByText("schedule.exportXlsx"));
    fireEvent.click(screen.getByText("schedule.exportCsv"));
    expect(onExport.mock.calls).toEqual([["xlsx"], ["csv"]]);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByLabelText("schedule.close"));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("says when there is nothing to list", () => {
    render(
      <TranslateProvider translate={(key) => key}>
        <ScheduleDialog onClose={vi.fn()} onExport={vi.fn()} schedule={{ ...shown, rows: [] }} />
      </TranslateProvider>,
    );
    expect(screen.getByText("schedule.empty")).toBeTruthy();
  });
});
