import { describe, expect, it } from "vitest";
import { DEFAULT_WINDOW, windowSchema, type WindowProps } from "./openings.ts";
import { transomHeight, windowPanels } from "./window-panels.ts";

const window = (patch: Partial<WindowProps>): WindowProps => ({
  ...DEFAULT_WINDOW,
  hostId: "00000000-0000-4000-8000-000000000001" as WindowProps["hostId"],
  position: 1000,
  ...patch,
});

describe("window panels", () => {
  it("without panels, splits the width into equal leaves of the window's operation", () => {
    const spans = windowPanels(window({ width: 1200, leaves: 3, operation: "casement" }));
    expect(spans.map((s) => [s.from, s.to])).toEqual([
      [0, 400],
      [400, 800],
      [800, 1200],
    ]);
    expect(spans.every((s) => s.operation === "casement")).toBe(true);
  });

  it("keeps a fixed leaf's width and shares the rest; scales when the widths do not fit", () => {
    const panels = [
      { operation: "fixed" as const, width: 600 },
      { operation: "sliding" as const },
      { operation: "sliding" as const },
    ];
    expect(windowPanels(window({ width: 1800, panels })).map((s) => s.to)).toEqual([
      600, 1200, 1800,
    ]);
    const tight = [
      { operation: "fixed" as const, width: 900 },
      { operation: "fixed" as const, width: 900 },
    ];
    expect(windowPanels(window({ width: 1200, panels: tight })).map((s) => s.to)).toEqual([
      600, 1200,
    ]);
  });

  it("caps a transom at half the window and validates panels in the schema", () => {
    expect(
      transomHeight(window({ height: 1000, transom: { height: 800, operation: "awning" } })),
    ).toBe(500);
    expect(transomHeight(window({}))).toBe(0);
    const ok = windowSchema.safeParse(window({ panels: [{ operation: "fixed" }] }));
    expect(ok.success).toBe(true);
    expect(windowSchema.safeParse(window({ panels: [] })).success).toBe(false);
  });
});
