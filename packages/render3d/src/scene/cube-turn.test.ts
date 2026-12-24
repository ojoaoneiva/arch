import { vec3 } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { cubeMatrix, viewRotation } from "./cube-turn.ts";
import { presetDirection } from "./camera-math.ts";

const origin = vec3(0, 0, 0);
/** Applies the CSS matrix (column-major) to a point of the cube's frame (x east, y south). */
const apply = (m: readonly number[], p: readonly number[]): number[] =>
  [0, 1, 2].map((i) => [0, 1, 2].reduce((sum, j) => sum + (m[j * 4 + i] ?? 0) * (p[j] ?? 0), 0));
const close = (a: readonly number[], b: readonly number[]): void => {
  a.forEach((v, i) => {
    expect(v).toBeCloseTo(b[i] ?? 0, 6);
  });
};

describe("cubeMatrix", () => {
  it("shows the south face to a camera in the south, up on top", () => {
    const m = cubeMatrix(vec3(0, -10, 0), origin, 0);
    close(apply(m, [0, 1, 0]), [0, 0, 1]); // the south face looks at the viewer
    close(apply(m, [0, 0, 1]), [0, -1, 0]); // up is up on screen (CSS y down)
    close(apply(m, [1, 0, 0]), [1, 0, 0]); // east to the right
  });

  it("turns east to the viewer when the camera goes east", () => {
    const m = cubeMatrix(vec3(10, 0, 0), origin, 0);
    close(apply(m, [1, 0, 0]), [0, 0, 1]);
    close(apply(m, [0, -1, 0]), [1, 0, 0]); // north is now to the right
  });

  it("follows the project's north like the standard views", () => {
    const north = Math.PI / 3;
    const d = presetDirection("front", north);
    const m = cubeMatrix(vec3(d.x * 10, d.y * 10, d.z * 10), origin, north);
    close(apply(m, [0, 1, 0]), [0, 0, 1]);
  });

  it("stays a rotation looking straight down", () => {
    const r = viewRotation(vec3(0, 0, 10), origin, 0);
    const [x = [], y = [], z = []] = r;
    expect(Math.hypot(...x)).toBeCloseTo(1, 9);
    expect(Math.hypot(...y)).toBeCloseTo(1, 9);
    close(z, [0, 0, 1]);
    close(apply(cubeMatrix(vec3(0, 0, 10), origin, 0), [0, -1, 0]), [0, -1, 0]); // north up
  });
});
