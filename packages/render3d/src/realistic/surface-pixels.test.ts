import { describe, expect, it } from "vitest";
import {
  colorPixels,
  fractal,
  heightField,
  jointMask,
  normalPixels,
  roughnessPixels,
  slopeAt,
  TEXTURE_SIZE,
  valueNoise,
} from "./surface-pixels.ts";
import { SURFACE_RECIPES } from "./surface-recipes.ts";

const n = TEXTURE_SIZE;

describe("procedural surfaces (M5C.18)", () => {
  it("keeps the noise in [0, 1] and tiles it at the period", () => {
    for (let i = 0; i < 50; i += 1) {
      const [x, y] = [i * 0.37, i * 0.73];
      const v = valueNoise(x, y, [4, 4], 3);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
      expect(valueNoise(x + 4, y + 8, [4, 4], 3)).toBeCloseTo(v, 6);
      const f = fractal(i / 50, ((i * 7) % 50) / 50, [8, 8], 1);
      expect(f).toBeGreaterThanOrEqual(0);
      expect(f).toBeLessThanOrEqual(1);
    }
  });

  it("cuts joints between the boards, shifted on every other row", () => {
    const joints = { across: 4, along: 2, width: 0.05 };
    expect(jointMask(0.01, 0.1, joints)).toBe(0);
    expect(jointMask(0.25, 0.1, joints)).toBe(1);
    // The second row's joint moved by half a board.
    expect(jointMask(0.26, 0.3, joints)).toBe(0);
    expect(jointMask(0.25, 0.01, joints)).toBe(0);
    // Square tiles line up: no shift.
    const tiles = { across: 4, along: 4, width: 0.05 };
    expect(jointMask(0.01, 0.3, tiles)).toBe(0);
    expect(jointMask(0.4, 0.3, tiles)).toBe(1);
  });

  it("makes the same field from the same recipe, and wood streakier along x", () => {
    const wood = SURFACE_RECIPES.floor;
    const field = heightField(wood);
    expect(field).toHaveLength(n * n);
    expect(heightField(wood)).toEqual(field);
    const along = Math.abs((field[10] ?? 0) - (field[11] ?? 0));
    const across = Math.abs((field[10] ?? 0) - (field[10 + n] ?? 0));
    expect(along).toBeLessThanOrEqual(across + 0.05);
  });

  it("writes colour, roughness and normals as texels of the recipe's ranges", () => {
    const recipe = SURFACE_RECIPES.wall;
    const field = heightField(recipe);
    const color = colorPixels(field, recipe);
    const rough = roughnessPixels(field, recipe);
    const normal = normalPixels(field, recipe);
    for (const data of [color, rough, normal]) expect(data).toHaveLength(n * n * 4);
    for (let k = 0; k < n * n; k += 97) {
      expect(color[k * 4]).toBeGreaterThanOrEqual(recipe.tones[0] - 1);
      expect(rough[k * 4 + 1]).toBeGreaterThanOrEqual(Math.floor(255 * recipe.roughness[1]) - 1);
      expect(rough[k * 4 + 2]).toBe(0);
      // A plaster wall is nearly flat: its normals point mostly out of the surface.
      expect(normal[k * 4 + 2]).toBeGreaterThan(200);
    }
  });

  it("measures the slope across the wrapped edges", () => {
    const field = new Float32Array(n * n);
    field[1] = 1;
    expect(slopeAt(field, 0, 0)).toEqual([0.5, 0]);
    field[n - 1] = 1;
    expect(slopeAt(field, 0, 0)[0]).toBeCloseTo(0);
  });
});
