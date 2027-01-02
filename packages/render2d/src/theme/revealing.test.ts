import type { ElementId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { drawingStyle } from "./drawing-styles.ts";
import { REVEALED, revealingInks } from "./revealing.ts";

describe("inks while showing what a view hides (M11.5)", () => {
  it("draws the hidden in one colour and the rest faint", () => {
    const id = "00000000-0000-4000-8000-000000000001" as ElementId;
    const base = { style: drawingStyle("technical"), unit: 1 };
    const { base: rest, bySource } = revealingInks({ base, bySource: new Map() }, new Set([id]));
    const lines = Object.values(bySource?.get(id)?.style.lines ?? {});
    expect(lines.length).toBeGreaterThan(0);
    for (const color of lines) expect(color).toEqual(REVEALED);
    // Black mixed with white paper: every channel is lighter than it was.
    const before = Object.values(base.style.lines) as unknown as number[][];
    const after = Object.values(rest.style.lines) as unknown as number[][];
    after.forEach((color, i) => {
      color.forEach((v, c) => {
        expect(v).toBeGreaterThanOrEqual(before[i]?.[c] ?? 0);
      });
    });
  });
});
