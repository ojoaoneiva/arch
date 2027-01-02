import { describe, expect, it } from "vitest";
import { smoothNormals } from "./smooth-normals.ts";

/** Two triangles sharing the edge x = 0, the second turned `angle` degrees down. */
const ridge = (angle: number) => {
  const a = (angle * Math.PI) / 180;
  const [x, y] = [Math.cos(a), -Math.sin(a)];
  return {
    positions: Float32Array.from([0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 0, x, y, 0, 0, 0, 1]),
    normals: Float32Array.from([...[0, 1, 0, 0, 1, 0, 0, 1, 0], ...[-y, x, 0, -y, x, 0, -y, x, 0]]),
  };
};

describe("rounded shading (M11.15)", () => {
  it("shares the normal across a gentle fold", () => {
    const out = smoothNormals(ridge(20));
    const tilt = Math.sin((10 * Math.PI) / 180);
    expect(out[0]).toBeCloseTo(tilt, 5);
    expect(out[9]).toBeCloseTo(tilt, 5);
    // The corner away from the fold keeps its own.
    expect([...out.slice(6, 9)]).toEqual([0, 1, 0]);
  });

  it("keeps a sharp edge sharp", () => {
    const mesh = ridge(90);
    const rounded = smoothNormals(mesh);
    mesh.normals.forEach((v, i) => {
      expect(rounded[i]).toBeCloseTo(v, 6);
    });
  });

  it("counts both sides of a face as one surface", () => {
    const mesh = ridge(0);
    for (let i = 10; i < 18; i += 3) mesh.normals[i] = -1;
    const out = smoothNormals(mesh);
    expect(out[1]).toBeCloseTo(1, 6);
    expect(out[10]).toBeCloseTo(-1, 6);
  });

  it("leaves the tip of a crowded fan as it is", () => {
    const count = 70;
    const normals = Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0.1));
    expect(smoothNormals({ positions: new Float32Array(count * 3), normals })).toEqual(normals);
  });

  it("gives finite normals for an incomplete file", () => {
    const out = smoothNormals({
      positions: Float32Array.from([0, 0, 0, 0]),
      normals: Float32Array.from([0, 1, 0, 0, 1, 0]),
    });
    expect([...out].every(Number.isFinite)).toBe(true);
  });
});
