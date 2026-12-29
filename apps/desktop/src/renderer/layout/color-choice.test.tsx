// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { ColorChoice } from "./color-choice.tsx";

afterEach(cleanup);

const open = () => {
  const onPick = vi.fn();
  render(
    <TranslateProvider translate={(key, values) => `${key}${values?.["color"] ?? ""}`}>
      <ColorChoice label="Cor" onPick={onPick} swatches={["#173289", "#b57b93"]} value="#173289" />
    </TranslateProvider>,
  );
  return onPick;
};

describe("colour choice (M10.28)", () => {
  it("marks the current swatch and picks another", () => {
    const onPick = open();
    const current = screen.getByRole("button", { name: "properties.colorSwatch#173289" });
    expect(current.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "properties.colorSwatch#b57b93" }));
    expect(onPick).toHaveBeenCalledWith("#b57b93");
  });

  it("hands on only the colour the picker closes with", () => {
    const onPick = open();
    const picker = screen.getByLabelText("properties.colorOther");
    fireEvent.input(picker, { target: { value: "#112233" } });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.change(picker, { target: { value: "#445566" } });
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith("#445566");
  });
});
