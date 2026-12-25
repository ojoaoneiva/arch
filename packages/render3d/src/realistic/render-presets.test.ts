import { describe, expect, it } from "vitest";
import { vec3 } from "@grafita/core";
import {
  frameSum,
  halton,
  pixelJitter,
  PRESETS,
  RENDER_PRESETS,
  SUN_RADIUS,
  sunSample,
} from "./render-presets.ts";

describe("render presets", () => {
  it("grow in size and frames from draft to ultra", () => {
    const sizes = RENDER_PRESETS.map((p) => PRESETS[p].width);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(PRESETS.draft.frames).toBe(1);
    expect(PRESETS.ultra.frames).toBeGreaterThan(PRESETS.high.frames);
    for (const p of RENDER_PRESETS) expect(PRESETS[p].width / PRESETS[p].height).toBeCloseTo(4 / 3);
  });

  it("spreads sub-pixel shifts with the Halton sequence", () => {
    expect(halton(1, 2)).toBe(0.5);
    expect(halton(2, 2)).toBe(0.25);
    expect(halton(3, 2)).toBe(0.75);
    expect(halton(1, 3)).toBeCloseTo(1 / 3);
    expect(pixelJitter(0)).toEqual({ x: 0, y: 0 });
    const shifts = Array.from({ length: 16 }, (_, i) => pixelJitter(i));
    for (const s of shifts) {
      expect(Math.abs(s.x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(s.y)).toBeLessThanOrEqual(0.5);
    }
  });

  it("samples the sun's disc around its centre", () => {
    const sun = vec3(0, -0.6, 0.8);
    expect(sunSample(sun, 0, 16)).toBe(sun);
    expect(sunSample(sun, 3, 1)).toBe(sun);
    for (let i = 1; i < 16; i++) {
      const s = sunSample(sun, i, 16);
      const angle = Math.acos(s.x * sun.x + s.y * sun.y + s.z * sun.z);
      expect(Math.hypot(s.x, s.y, s.z)).toBeCloseTo(1);
      expect(angle).toBeGreaterThan(0);
      expect(angle).toBeLessThanOrEqual(SUN_RADIUS * 1.01);
    }
    const zenith = sunSample(vec3(0, 0, 1), 5, 8);
    expect(zenith.z).toBeGreaterThan(0.99);
  });

  it("averages accumulated frames", () => {
    const sum = frameSum(4);
    sum.add(new Uint8ClampedArray([0, 100, 255, 255]));
    sum.add(new Uint8ClampedArray([255, 101, 255, 255]));
    expect([...sum.average()]).toEqual([128, 101, 255, 255]);
  });
});
