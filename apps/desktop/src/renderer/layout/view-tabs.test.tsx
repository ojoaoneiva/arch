// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { ViewTabs } from "./view-tabs.tsx";

const TABS = [
  { id: "level", title: "Planta" },
  { id: "view:a", title: "Corte AA" },
  { id: "sheet:b", title: "A01" },
];

const shown = (handlers: { onSelect?: () => void; onClose?: () => void; onMove?: () => void }) =>
  render(
    <TranslateProvider translate={(key) => key}>
      <ViewTabs
        activeId="view:a"
        onClose={handlers.onClose ?? vi.fn()}
        onMove={handlers.onMove ?? vi.fn()}
        onSelect={handlers.onSelect ?? vi.fn()}
        tabs={TABS}
      />
    </TranslateProvider>,
  );

afterEach(cleanup);

describe("view tabs (M5B.20)", () => {
  it("shows every open view side by side, the shown one selected", () => {
    const onSelect = vi.fn();
    shown({ onSelect });
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Planta", "Corte AA", "A01"]);
    expect(tabs[1]?.getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByText("A01"));
    expect(onSelect).toHaveBeenCalledWith("sheet:b");
  });

  it("closes with the cross or the middle button", () => {
    const onClose = vi.fn();
    shown({ onClose });
    fireEvent.click(screen.getAllByLabelText("views.close")[0] as HTMLElement);
    fireEvent(screen.getByText("A01"), new MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(onClose.mock.calls).toEqual([["level"], ["sheet:b"]]);
  });

  it("puts a dragged tab where it is dropped", () => {
    const onMove = vi.fn();
    shown({ onMove });
    const [first, , last] = screen
      .getAllByRole("tab")
      .map((tab) => tab.parentElement as HTMLElement);
    fireEvent.dragStart(last as HTMLElement);
    fireEvent.dragOver(first as HTMLElement);
    fireEvent.drop(first as HTMLElement);
    expect(onMove).toHaveBeenCalledWith("sheet:b", 0);
    fireEvent.drop(first as HTMLElement);
    expect(onMove).toHaveBeenCalledTimes(1);
  });
});
