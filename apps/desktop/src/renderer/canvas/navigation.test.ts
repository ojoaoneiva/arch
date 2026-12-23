import { describe, expect, it } from "vitest";
import { DOUBLE_CLICK_MS, isDoubleClick } from "./use-canvas-pointer.ts";
import { dragged } from "./view3d-canvas.tsx";

describe("mouse navigation (M5B.18, doc 08)", () => {
  it("takes two middle presses close together as a double click", () => {
    expect(isDoubleClick(undefined, 100)).toBe(false);
    expect(isDoubleClick(100, 100 + DOUBLE_CLICK_MS)).toBe(true);
    expect(isDoubleClick(100, 101 + DOUBLE_CLICK_MS)).toBe(false);
  });

  it("does not pick in 3D after the press dragged the camera", () => {
    expect(dragged(undefined, { clientX: 50, clientY: 50 })).toBe(false);
    expect(dragged({ x: 10, y: 10 }, { clientX: 12, clientY: 13 })).toBe(false);
    expect(dragged({ x: 10, y: 10 }, { clientX: 30, clientY: 10 })).toBe(true);
  });
});
