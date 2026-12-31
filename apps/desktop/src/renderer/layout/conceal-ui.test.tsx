// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { CanvasMenu } from "./canvas-menu.tsx";
import { CutSection } from "./cut-section.tsx";
import { HiddenRow } from "./hidden-row.tsx";
import { RevealBanner } from "./reveal-banner.tsx";

const wrap = (node: React.ReactNode) =>
  render(<TranslateProvider translate={(key) => key}>{node}</TranslateProvider>);
const press = (name: string): void => {
  fireEvent.click(screen.getByRole("button", { name }));
};

afterEach(cleanup);

describe("hidden elements and cut plane controls (M11.3 to M11.5)", () => {
  it("counts the hidden and turns their showing on", () => {
    const onReveal = vi.fn();
    wrap(<HiddenRow count={3} onReveal={onReveal} revealing={false} />);
    press("conceal.show");
    expect(onReveal).toHaveBeenCalledWith(true);
  });

  it("offers only what the selection can do", () => {
    const spies = { onAction: vi.fn(), onShowAll: vi.fn(), onLeave: vi.fn() };
    wrap(<RevealBanner action="show" count={2} {...spies} />);
    press("conceal.unhide");
    press("conceal.unhideAll");
    press("conceal.leave");
    for (const spy of Object.values(spies)) expect(spy).toHaveBeenCalledOnce();
    cleanup();
    wrap(<RevealBanner action={undefined} count={0} {...spies} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("runs a menu item and closes", () => {
    const [run, onClose] = [vi.fn(), vi.fn()];
    const items = [{ labelKey: "conceal.hide", shortcut: "EH", run }];
    wrap(<CanvasMenu at={{ x: 10, y: 20 }} items={items} onClose={onClose} />);
    fireEvent.click(screen.getByRole("menuitem"));
    expect(run).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("edits the cut: position, side, plane shown", () => {
    const onChange = vi.fn();
    const cut = { direction: "longitudinal", position: 1000 } as const;
    const range = { min: 0, max: 4000 };
    wrap(<CutSection cut={cut} onChange={onChange} onToggle={vi.fn()} range={range} />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: "2500" } });
    const typed = screen.getByLabelText("view3d.cutDistance");
    fireEvent.change(typed, { target: { value: "1,5" } });
    fireEvent.keyDown(typed, { key: "Enter" });
    press("view3d.cutFlip");
    fireEvent.click(screen.getByLabelText("view3d.cutShowPlane"));
    expect(onChange.mock.calls).toEqual([
      [{ position: 2500 }],
      [{ position: 1500 }],
      [{ flipped: true }],
      [{ visible: false }],
    ]);
    // A horizontal cut is no section: nothing to save.
    expect(screen.queryByRole("button", { name: "view3d.cutSave" })).toBeNull();
  });
});
