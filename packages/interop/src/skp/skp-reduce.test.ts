import { describe, expect, it } from "vitest";
import { clustered } from "./skp-reduce.ts";

/** A flat square of `size` mm in n × n cells of two triangles. */
const sheet = (size: number, n: number) => {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= n; j += 1)
    for (let i = 0; i <= n; i += 1) positions.push((i * size) / n, (j * size) / n, 0);
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) {
      const a = j * (n + 1) + i;
      indices.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  return { positions, indices };
};

const area = ({ positions: p, indices }: ReturnType<typeof clustered>): number => {
  let sum = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (indices[t + k] ?? 0) * 3) as [number, number, number];
    const at = (i: number): number => p[i] ?? 0;
    sum +=
      ((at(b) - at(a)) * (at(c + 1) - at(a + 1)) - (at(c) - at(a)) * (at(b + 1) - at(a + 1))) / 2;
  }
  return sum;
};

describe("fewer triangles (M11.15)", () => {
  it("joins what is finer than the cell and keeps the shape", () => {
    const fine = sheet(1000, 100);
    const less = clustered(fine, 50);
    expect(less.indices.length).toBeLessThan(fine.indices.length / 10);
    expect(area(less)).toBeGreaterThan(900_000);
    expect(less.indices.every((i) => i < less.positions.length / 3)).toBe(true);
  });

  it("leaves what is larger than the cell as it is, on both sides of zero", () => {
    const box = { positions: [-500, 0, 0, 500, 0, 0, 0, -800, 200], indices: [0, 1, 2] };
    expect(clustered(box, 4)).toEqual(box);
  });
});
