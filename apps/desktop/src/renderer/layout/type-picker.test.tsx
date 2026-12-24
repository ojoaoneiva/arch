// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TranslateProvider } from "../i18n/i18n-context.tsx";
import { NEW_TYPE, type FormField } from "./form-field.ts";
import { TypePicker } from "./type-picker.tsx";

afterEach(cleanup);

const listed = (): HTMLElement[] => within(screen.getByRole("listbox")).getAllByRole("option");

const field: FormField = {
  key: "family",
  labelKey: "properties.family",
  kind: "select",
  value: "sofa",
  creates: true,
  options: [
    { value: "sofa", label: "Sofá", literal: true, group: "living" },
    { value: "armchair", label: "Poltrona", literal: true, group: "living" },
    { value: "bed", label: "Cama", literal: true, group: "bedroom" },
  ],
};

const open = (onPick = vi.fn()) => {
  render(
    <TranslateProvider translate={(key, values) => `${key}${values?.["name"] ?? ""}`}>
      <TypePicker field={field} onPick={onPick} />
    </TranslateProvider>,
  );
  fireEvent.click(screen.getByRole("button", { expanded: false }));
  return onPick;
};

describe("type picker (M5B.17, board Seletor dentro de Propriedades)", () => {
  it("filters by category and counts what is shown", () => {
    open();
    expect(listed()).toHaveLength(3);
    fireEvent.change(screen.getByLabelText("properties.typeCategory"), {
      target: { value: "bedroom" },
    });
    expect(listed().map((o) => o.textContent)).toEqual(["Camabedroom"]);
  });

  it("searches by name", () => {
    open();
    fireEvent.change(screen.getByLabelText("panel.search"), { target: { value: "polt" } });
    expect(listed()).toHaveLength(1);
  });

  it("makes a new type from the current one", () => {
    const onPick = open();
    fireEvent.click(screen.getByText("properties.newType"));
    expect(onPick).toHaveBeenCalledWith(`${NEW_TYPE}properties.typeCopySofá`);
  });
});
