// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test, vi } from "vitest";
import { Tabs } from "./tabs.js";

const label = "Views";
const planLabel = "Plan";
const threeDimensionalLabel = "3D";
const planContent = "Plan view";
const planValue = "plan";
const threeDimensionalValue = "3d";
const disabledValue = "sheet";
const disabledLabel = "Sheet";
const tabs = [
  { value: planValue, label: planLabel, content: planContent },
  { value: threeDimensionalValue, label: threeDimensionalLabel },
  { value: disabledValue, label: disabledLabel, disabled: true },
];

test("selects view tabs with keyboard-accessible labels", async () => {
  const onValueChange = vi.fn();
  const { container } = render(
    <Tabs label={label} onValueChange={onValueChange} tabs={tabs} value={planValue} />,
  );

  expect(screen.getByRole("tab", { name: planLabel }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("tabpanel").textContent).toBe(planContent);
  fireEvent.mouseDown(screen.getByRole("tab", { name: threeDimensionalLabel }), {
    button: 0,
    ctrlKey: false,
  });
  expect(onValueChange).toHaveBeenCalledWith(threeDimensionalValue);
  fireEvent.mouseDown(screen.getByRole("tab", { name: disabledLabel }), {
    button: 0,
    ctrlKey: false,
  });
  expect(onValueChange).not.toHaveBeenCalledWith(disabledValue);
  expect((await axe(container)).violations).toEqual([]);
});
