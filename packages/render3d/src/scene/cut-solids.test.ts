import { box, type Mesh } from "@grafita/geometry";
import type { ElementId } from "@grafita/core";
import type { Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { cutPlaneOf } from "./cut-plane.ts";
import { cutFaces, cutSolids, sideOf } from "./cut-solids.ts";

const solid = (mesh: Mesh, more: Partial<Solid> = {}): Solid => ({
  source: "w" as ElementId,
  mesh,
  material: "wall",
  ...more,
});
const cube = box({ x: 0, y: 0 }, { x: 2000, y: 2000, z0: 0, z1: 3000 });

/** Twice the area of a mesh. */
const area = ({ positions, indices }: Mesh): number => {
  const at = (i: number) => [0, 1, 2].map((k) => positions[(indices[i] ?? 0) * 3 + k] ?? 0);
  let sum = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [at(t), at(t + 1), at(t + 2)] as [number[], number[], number[]];
    const u = b.map((v, i) => v - (a[i] ?? 0)) as [number, number, number];
    const w = c.map((v, i) => v - (a[i] ?? 0)) as [number, number, number];
    sum += Math.hypot(
      u[1] * w[2] - u[2] * w[1],
      u[2] * w[0] - u[0] * w[2],
      u[0] * w[1] - u[1] * w[0],
    );
  }
  return sum / 2;
};

describe("solids cut by the plane (M11.1)", () => {
  it("tells which side a solid is on", () => {
    expect(sideOf(cube, cutPlaneOf({ direction: "horizontal", position: 4000 }))).toBe("kept");
    expect(sideOf(cube, cutPlaneOf({ direction: "horizontal", position: -1 }))).toBe("gone");
    expect(sideOf(cube, cutPlaneOf({ direction: "transversal", position: 0 }))).toBe("crossed");
  });

  it("leaves nothing of the removed side, whichever is kept", () => {
    for (const flipped of [false, true]) {
      const plane = cutPlaneOf({ direction: "transversal", position: 400, flipped });
      const [rest] = cutSolids([solid(cube)], plane);
      const xs = (rest?.mesh.positions ?? []).filter((_, i) => i % 3 === 0);
      expect(Math.min(...xs)).toBeCloseTo(flipped ? -1000 : 400);
      expect(Math.max(...xs)).toBeCloseTo(flipped ? 400 : 1000);
    }
  });

  it("fills the cut in every direction", () => {
    const sizes = { longitudinal: 6e6, transversal: 6e6, horizontal: 4e6 } as const;
    for (const direction of ["longitudinal", "transversal", "horizontal"] as const) {
      const [face] = cutFaces([solid(cube)], cutPlaneOf({ direction, position: 500 }));
      expect(face?.cutFace).toBe(true);
      expect(area(face?.mesh ?? cube)).toBeCloseTo(sizes[direction], -2);
    }
  });

  it("leaves holes open and does not fill glass, paint or terrain", () => {
    const inner = box({ x: 0, y: 0 }, { x: 1000, y: 1000, z0: -10, z1: 3010 });
    const count = cube.positions.length / 3;
    const tube: Mesh = {
      positions: [...cube.positions, ...inner.positions],
      indices: [...cube.indices, ...inner.indices.map((i) => i + count)],
    };
    const plane = cutPlaneOf({ direction: "horizontal", position: 1000 });
    const [face] = cutFaces([solid(tube)], plane);
    expect(area(face?.mesh ?? cube)).toBeCloseTo(3e6, -2);
    const open = [
      solid(cube, { material: "glass" }),
      solid(cube, { skin: true }),
      solid(cube, { material: "terrain" }),
    ];
    expect(cutFaces(open, plane)).toEqual([]);
    expect(cutSolids(open, plane)).toHaveLength(3);
    expect(cutSolids(open, undefined)).toBe(open);
  });
});
