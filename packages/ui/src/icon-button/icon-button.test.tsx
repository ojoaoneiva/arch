// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test, vi } from "vitest";
import { Tooltip } from "../tooltip/tooltip.js";
import { IconButton } from "./icon-button.js";

const label = "Add item";
const icon = <svg aria-hidden="true" viewBox="0 0 16 16" />;

test("exposes its accessible label, active state and disabled behavior", async () => {
  const onClick = vi.fn();
  const { container, rerender } = render(
    <IconButton icon={icon} label={label} onClick={onClick} />,
  );
  const button = screen.getByRole("button", { name: label });
  expect(button.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();
  expect((await axe(container)).violations).toEqual([]);

  rerender(<IconButton active icon={icon} label={label} onClick={onClick} disabled />);
  const activeButton = screen.getByRole("button", { name: label });
  expect(activeButton.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(activeButton);
  expect(onClick).toHaveBeenCalledOnce();
});

test("keeps its own style when a Tooltip wraps it", () => {
  const { container } = render(
    <Tooltip content={label}>
      <IconButton icon={icon} label={label} />
    </Tooltip>,
  );
  const button = container.querySelector("button");
  expect(button?.classList.contains("ui-icon-button")).toBe(true);
  expect(button?.classList.contains("ui-tooltip-trigger")).toBe(true);
});
