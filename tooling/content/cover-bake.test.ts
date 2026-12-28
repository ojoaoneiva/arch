import { describe, expect, it } from "vitest";
import { bakeCover, type Clump } from "./cover-bake.ts";
import { canvasOver, draw, type Surface } from "./raster.ts";

const square = (z: number, half: number): Surface => ({
  positions: Float32Array.from([-half, -half, z, half, -half, z, half, half, z, -half, half, z]),
  uvs: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]),
  indices: Uint32Array.from([0, 1, 2, 0, 2, 3]),
  texture: undefined,
  cutout: false,
});

describe("the pipeline's rasterizer (M9)", () => {
  it("keeps the nearest surface where two overlap", () => {
    const canvas = canvasOver([-1, 1, -1, 1], 8, 8);
    const ink = new Array<number>(64).fill(0);
    draw(
      canvas,
      square(0.2, 1),
      (p) => p,
      (at) => (ink[at] = 1),
    );
    draw(
      canvas,
      square(0.1, 1),
      (p) => p,
      (at) => (ink[at] = 2),
    );
    draw(
      canvas,
      square(0.5, 0.5),
      (p) => p,
      (at) => (ink[at] = 3),
    );
    expect(ink.filter((x) => x === 2)).toEqual([]);
    expect(ink[4 * 8 + 4]).toBe(3);
    expect(ink[0]).toBe(1);
  });
});

describe("ground covers (M9)", () => {
  // A flat tuft 6 cm wide lying 1 cm up, in model space (Y up).
  const tuft: Clump = {
    surfaces: [
      {
        ...square(0, 0.03),
        positions: Float32Array.from([
          -0.03, 0.01, -0.03, 0.03, 0.01, -0.03, 0.03, 0.01, 0.03, -0.03, 0.01, 0.03,
        ]),
      },
    ],
    radius: 0.03,
  };
  const options = { size: 0.2, pixels: 32, seed: 3 };

  it("bakes colour, normal and ORM of the sizes asked, the same for the same seed", () => {
    const a = bakeCover([tuft], options);
    expect([a.color.width, a.normal.width, a.orm.width]).toEqual([32, 16, 16]);
    expect(Array.from(bakeCover([tuft], options).color.data)).toEqual(Array.from(a.color.data));
  });

  it("is matte, not metal, and leans its normals little (flat tufts)", () => {
    const { orm, normal } = bakeCover([tuft], options);
    expect(orm.data[1]).toBe(224);
    expect(orm.data[2]).toBe(0);
    const blues = Array.from(normal.data).filter((_, i) => i % 4 === 2);
    expect(Math.min(...blues)).toBeGreaterThan(200);
  });
});
