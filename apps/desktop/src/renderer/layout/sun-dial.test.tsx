// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INITIAL_VIEW3D } from "../editor/bim/view3d-options.ts";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { SceneNotice, SceneSwitch } from "./scene-notice.tsx";
import { hourAtX, SunDial } from "./sun-dial.tsx";

const wrap = (node: React.ReactNode) =>
  render(<TranslateProvider translate={(key) => key}>{node}</TranslateProvider>);

afterEach(cleanup);

describe("sun dial (M5B.4)", () => {
  it("maps the arc to the hours: sunrise right, noon on top, sunset left", () => {
    expect(hourAtX(800)).toBe(6);
    expect(hourAtX(500)).toBe(12);
    expect(hourAtX(200)).toBe(18);
    expect(hourAtX(2000)).toBe(6);
  });

  it("turns the cardinal points with the north", () => {
    const at = (north: number) => {
      wrap(
        <SunDial north={north} onChange={vi.fn()} onNorth={vi.fn()} settings={INITIAL_VIEW3D} />,
      );
      const n = screen.getByText("view3d.northShort");
      const x = Number(n.getAttribute("x"));
      cleanup();
      return x;
    };
    // North straight up the ring, then a quarter turn counter-clockwise to the left.
    expect(at(0)).toBeCloseTo(500);
    expect(at(Math.PI / 2)).toBeLessThan(250);
  });

  it("labels the sun with the part of the day and its hour", () => {
    wrap(
      <SunDial
        north={0}
        onChange={vi.fn()}
        onNorth={vi.fn()}
        settings={{ ...INITIAL_VIEW3D, hour: 9 }}
      />,
    );
    expect(screen.getByText("view3d.morning 09:00")).toBeTruthy();
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("9");
  });
});

describe("saved 3D views (M5B.3)", () => {
  it("switches between the live view and the saved ones, hidden when there are none", () => {
    const onPick = vi.fn();
    const { container } = wrap(<SceneSwitch current={undefined} onPick={onPick} scenes={[]} />);
    expect(container.textContent).toBe("");
    cleanup();
    wrap(<SceneSwitch current="a" onPick={onPick} scenes={[{ id: "a", name: "Vista 3D · 01" }]} />);
    expect(screen.getByRole("radio", { name: "Vista 3D · 01" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "view3d.live" }));
    expect(onPick).toHaveBeenCalledWith(undefined);
  });

  it("tells the new view with its hour and projection, and can save a picture", () => {
    const onPicture = vi.fn();
    wrap(
      <SceneNotice
        detail="09:00 · Axonométrica"
        name="Vista 3D · 01"
        onClose={vi.fn()}
        onPicture={onPicture}
      />,
    );
    expect(screen.getByRole("status").textContent).toContain("Vista 3D · 01");
    fireEvent.click(screen.getByRole("button", { name: "view3d.picture" }));
    expect(onPicture).toHaveBeenCalled();
  });
});
