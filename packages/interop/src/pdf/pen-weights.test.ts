import { describe, expect, it } from "vitest";
import { penWidth } from "./pen-weights.ts";

describe("pens by scale (M5C.15, ADR-058)", () => {
  it("draws cut lines thicker at finer scales and keeps annotation fine", () => {
    expect([20, 50, 100, 200].map((s) => penWidth("cut", s))).toEqual([0.7, 0.5, 0.35, 0.25]);
    expect(penWidth("view", 50)).toBe(0.25);
    expect(penWidth("fine", 1000)).toBe(0.13);
    expect(penWidth("object", 5)).toBe(0.25);
  });
});
