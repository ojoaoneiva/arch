import { vec2, type ElementId } from "@grafita/core";
import type { TextPrimitive } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { drawingStyle } from "../theme/drawing-styles.ts";
import { drawTexts, type TextContext } from "./text-layer.ts";

const recorder = () => {
  const calls: string[] = [];
  const context: TextContext = {
    font: "",
    fillStyle: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    translate: (x, y) => calls.push(`translate ${String(x)} ${String(y)}`),
    rotate: (a) => calls.push(`rotate ${String(a)}`),
    fillText: (text) => calls.push(`text ${text}`),
    clearRect: () => calls.push("clear"),
  };
  return { context, calls };
};

const text = (height: number): TextPrimitive => ({
  kind: "text",
  source: "t" as ElementId,
  position: vec2(0, 0),
  text: "<b>Sala</b>",
  height,
  rotation: 0,
  align: "center",
  style: "detail",
});

describe("text layer", () => {
  it("draws readable text at its screen place, as plain glyphs", () => {
    const { context, calls } = recorder();
    const view = { center: vec2(0, 0), mmPerPixel: 10, width: 200, height: 100 };
    const scene = {
      primitives: [text(125), text(1)],
      preview: [],
      selected: new Set<ElementId>(),
      inks: { base: { style: drawingStyle("sage"), unit: 50 } },
    };
    expect(drawTexts(context, scene, view)).toBe(1);
    expect(context.fillStyle).toBe("rgb(18 20 19)");
    expect(calls).toContain("translate 100 50");
    expect(calls).toContain("text <b>Sala</b>");
    expect(context.font).toContain("12.5px");
  });
});
