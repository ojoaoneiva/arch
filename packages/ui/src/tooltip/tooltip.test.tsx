// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test } from "vitest";
import { Tooltip } from "./tooltip.js";

const triggerLabel = "More information";
const tooltipText = "Additional details";

test("provides an accessible trigger and passes axe checks", async () => {
  const { container } = render(
    <Tooltip content={tooltipText}>
      <button type="button">{triggerLabel}</button>
    </Tooltip>,
  );

  expect(screen.getByRole("button", { name: triggerLabel })).toBeDefined();
  expect((await axe(container)).violations).toEqual([]);
});

test("supports a controlled open state", () => {
  render(
    <Tooltip content={tooltipText} open>
      <button type="button">{triggerLabel}</button>
    </Tooltip>,
  );

  expect(screen.getByRole("tooltip").textContent).toContain(tooltipText);
});
