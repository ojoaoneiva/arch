// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test } from "vitest";
import { TextField } from "./text-field.js";

const label = "Length";
const unit = "mm";
const error = "Enter a valid length.";

test("labels its input, describes units and exposes validation errors", async () => {
  const { container, rerender } = render(<TextField label={label} />);
  const input = screen.getByRole<HTMLInputElement>("textbox", { name: label });
  fireEvent.change(input, { target: { value: "1200" } });
  expect(input.value).toBe("1200");
  expect((await axe(container)).violations).toEqual([]);

  rerender(<TextField disabled error={error} label={label} unit={unit} />);
  expect(screen.getByRole("alert").textContent).toBe(error);
  expect(screen.getByRole<HTMLInputElement>("textbox", { name: label }).disabled).toBe(true);
  expect(screen.getByText(unit)).toBeDefined();
});
