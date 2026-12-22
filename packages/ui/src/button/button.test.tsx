// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, test, vi } from "vitest";
import { Button } from "./button.js";

const label = "Continue";
const secondaryVariant = "secondary";

test("renders variants, handles clicks and is accessible", async () => {
  const onClick = vi.fn();
  const { container, rerender } = render(<Button onClick={onClick}>{label}</Button>);
  const button = screen.getByRole("button", { name: label });

  fireEvent.click(button);
  expect(onClick).toHaveBeenCalledOnce();
  expect((await axe(container)).violations).toEqual([]);

  rerender(
    <Button disabled onClick={onClick} variant={secondaryVariant}>
      {label}
    </Button>,
  );
  fireEvent.click(screen.getByRole("button", { name: label }));
  expect(onClick).toHaveBeenCalledOnce();
});
