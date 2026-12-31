import { VIEW_STYLES } from "@grafita/core";
import { contrastOnWhite, mix, rgb, toHex, type Rgb } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { drawingStyle } from "./drawing-styles.ts";

const grey = (color: Rgb): boolean => {
  const [r, g, b] = color;
  return r === g && g === b;
};

/** The interface's own colours, the same in every style. */
const INTERFACE = new Set(["selected", "hover", "preview"]);

describe("drawing styles", () => {
  it("has the measured colours of each reference", () => {
    const brutalist = drawingStyle("brutalist");
    expect(toHex(brutalist.background ?? [0, 0, 0])).toBe(0xf0ece0);
    expect(toHex(brutalist.fills.cut)).toBe(0x141312);
    const soft = drawingStyle("soft");
    expect(toHex(soft.background ?? [0, 0, 0])).toBe(0xedebe9);
    expect(toHex(soft.fills.cut)).toBe(0xffffff);
    expect(toHex(soft.lines.outline ?? [0, 0, 0])).toBe(0x959595);
    const sage = drawingStyle("sage");
    expect(toHex(sage.background ?? [0, 0, 0])).toBe(0xdcddd7);
    expect(toHex(sage.lines.text ?? [0, 0, 0])).toBe(0x121413);
    expect(drawingStyle("technical").background).toBeUndefined();
  });

  it("draws Preto e branco with black, white and greys only", () => {
    const { lines, fills } = drawingStyle("presentation");
    const inked = Object.entries(lines as unknown as Record<string, Rgb>).filter(
      ([key]) => !INTERFACE.has(key),
    );
    expect(inked.every(([, color]) => grey(color))).toBe(true);
    expect(Object.values(fills).every(grey)).toBe(true);
  });

  it("gives every style a colour for every fill", () => {
    const tones = Object.keys(drawingStyle("technical").fills);
    for (const style of VIEW_STYLES)
      expect(Object.keys(drawingStyle(style).fills).sort()).toEqual([...tones].sort());
  });
});

describe("Monocromático", () => {
  const BLUE = rgb(0x173289);

  it("mixes its tones from one colour, light or full", () => {
    const light = drawingStyle("monochrome");
    expect(toHex(light.lines.line)).toBe(0x173289);
    expect(light.fills.glass).toEqual(mix([1, 1, 1], BLUE, 0.2));
    const full = drawingStyle("monochrome", { color: "#173289", fill: 1 });
    expect(full.fills.surface).toEqual(mix([1, 1, 1], BLUE, 0.24));
    expect(drawingStyle("monochrome")).toBe(light);
  });

  it("darkens the line of a pale colour until it reads, not its faces", () => {
    const pale = drawingStyle("monochrome", { color: "#ffd0e0", fill: 0 });
    expect(contrastOnWhite(pale.lines.line)).toBeGreaterThanOrEqual(3);
    expect(contrastOnWhite(rgb(0xffd0e0))).toBeLessThan(3);
    expect(pale.fills.ground).toEqual(rgb(0xffd0e0));
  });
});
