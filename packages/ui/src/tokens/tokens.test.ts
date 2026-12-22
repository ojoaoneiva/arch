import { expect, test } from "vitest";
import { tokens } from "./tokens.js";

test("exports semantic CSS custom properties", () => {
  expect(tokens.surface).toBe("var(--ui-surface)");
  expect(tokens.accent).toBe("var(--ui-accent)");
  expect(Object.values(tokens).every((value) => value.startsWith("var(--ui-"))).toBe(true);
});
