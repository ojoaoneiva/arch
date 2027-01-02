import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { rippleAt, waterPixels } from "./water-pixels.ts";

describe("water pixels", () => {
  it("repeat without a seam (property)", async () => {
    const unit = fc.double({ min: 0, max: 1, noNaN: true });
    await fc.assert(
      fc.property(unit, unit, (u, v) => {
        const [a, b] = [rippleAt(u, v), rippleAt(u + 1, v - 1)];
        expect(a.dx).toBeCloseTo(b.dx, 6);
        expect(a.dy).toBeCloseTo(b.dy, 6);
      }),
    );
  });

  it("lean as much one way as the other, so the water stays level", () => {
    const pixels = waterPixels(64);
    for (const channel of [0, 1]) {
      let sum = 0;
      for (let i = channel; i < pixels.length; i += 4) sum += pixels[i] ?? 0;
      expect(sum / (64 * 64)).toBeCloseTo(127.5, -1);
    }
  });
});
