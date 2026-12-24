import { describe, expect, it } from "vitest";
import { linearColors } from "./linear-color.ts";

const encode = (l: number): number => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);

describe("linear colours", () => {
  it("round-trips through the sRGB encoding three.js applies on output", () => {
    const srgb = new Float32Array([0, 0.02, 0.286, 0.5, 1]);
    const back = [...linearColors(srgb)].map(encode);
    back.forEach((v, i) => {
      expect(v).toBeCloseTo(srgb[i] ?? NaN, 5);
    });
    expect(linearColors(srgb)[2]).toBeLessThan(0.07);
  });
});
