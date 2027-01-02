// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { INITIAL_VIEW3D } from "../editor/bim/view3d-options.ts";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { EnvironmentPanel } from "./environment-panel.tsx";
import { RenderMenu } from "./render-menu.tsx";

const wrap = (node: React.ReactNode) =>
  render(<TranslateProvider translate={(key) => key}>{node}</TranslateProvider>);

afterEach(cleanup);

describe("environment card (M7.5, M7.6, M7.4)", () => {
  it("changes the hour, weather, wind, exposure and quality", () => {
    const onChange = vi.fn();
    const onQuality = vi.fn();
    wrap(
      <EnvironmentPanel
        onChange={onChange}
        onDusk={vi.fn()}
        onQuality={onQuality}
        quality="auto"
        settings={INITIAL_VIEW3D}
      />,
    );
    fireEvent.change(screen.getByLabelText("view3d.environment.hour"), {
      target: { value: "21" },
    });
    fireEvent.change(screen.getByLabelText("view3d.environment.weather"), {
      target: { value: "rain" },
    });
    fireEvent.change(screen.getByLabelText("view3d.environment.wind"), {
      target: { value: "0.5" },
    });
    fireEvent.change(screen.getByLabelText("view3d.environment.exposure"), {
      target: { value: "-1" },
    });
    fireEvent.change(screen.getByLabelText("view3d.environment.quality"), {
      target: { value: "low" },
    });
    expect(onChange.mock.calls).toEqual([
      [{ hour: 21 }],
      [{ weather: "rain" }],
      [{ wind: 0.5 }],
      [{ exposure: -1 }],
    ]);
    expect(onQuality).toHaveBeenCalledWith("low");
  });

  it("says where the environment shows unless the style is realistic", () => {
    wrap(
      <EnvironmentPanel
        onChange={vi.fn()}
        onDusk={vi.fn()}
        onQuality={vi.fn()}
        quality="auto"
        settings={INITIAL_VIEW3D}
      />,
    );
    const shown = screen.queryByText("view3d.environment.hint") !== null;
    cleanup();
    wrap(
      <EnvironmentPanel
        onChange={vi.fn()}
        onDusk={vi.fn()}
        onQuality={vi.fn()}
        quality="auto"
        settings={{ ...INITIAL_VIEW3D, style: "realistic" }}
      />,
    );
    expect(shown).toBe(INITIAL_VIEW3D.style !== "realistic");
    expect(screen.queryByText("view3d.environment.hint")).toBeNull();
  });
});

describe("render menu (M7.10)", () => {
  it("offers the four presets and hands back the one picked", () => {
    const onPick = vi.fn();
    wrap(<RenderMenu onPick={onPick} />);
    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(4);
    fireEvent.click(items[3] as HTMLElement);
    expect(onPick).toHaveBeenCalledWith("ultra");
  });
});
