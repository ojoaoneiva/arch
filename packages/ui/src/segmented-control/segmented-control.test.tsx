// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test, vi } from "vitest";
import { SegmentedControl } from "./segmented-control.js";

const groupLabel = "View";
const planLabel = "Plan";
const threeDimensionalLabel = "3D";
const planValue = "plan";
const threeDimensionalValue = "3d";
const options = [
  { value: planValue, label: planLabel },
  { value: threeDimensionalValue, label: threeDimensionalLabel },
];

test("selects options accessibly and supports the disabled state", async () => {
  const onValueChange = vi.fn();
  const { container, rerender } = render(
    <SegmentedControl
      label={groupLabel}
      onValueChange={onValueChange}
      options={options}
      value={planValue}
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: threeDimensionalLabel }));
  expect(onValueChange).toHaveBeenCalledWith(threeDimensionalValue);
  expect((await axe(container)).violations).toEqual([]);

  rerender(
    <SegmentedControl
      disabled
      label={groupLabel}
      onValueChange={onValueChange}
      options={options}
      value={planValue}
    />,
  );
  expect(screen.getByRole("radio", { name: threeDimensionalLabel }).hasAttribute("disabled")).toBe(
    true,
  );
});
