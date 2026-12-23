import { MESH_LIMITS } from "@grafita/core";
import { checkIntegrity } from "openskp";
import { describe, expect, it } from "vitest";
import { convexHull, simplifiedHull } from "./skp-outline.ts";
import { readSkp } from "./skp-read.ts";
import { skpExportSchema, skpImportSchema, type SkpExport } from "./skp-types.ts";
import { writeSkp } from "./skp-write.ts";

/** A 1000 × 600 × 800 mm box, its corner at (2000, 3000, 0), 12 triangles facing out. */
const box = (): SkpExport => {
  const [x0, y0, x1, y1, z1] = [2000, 3000, 3000, 3600, 800];
  const positions = [
    [x0, y0, 0],
    [x1, y0, 0],
    [x1, y1, 0],
    [x0, y1, 0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ].flat();
  const quads = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ];
  const indices = quads.flatMap(([a = 0, b = 0, c = 0, d = 0]) => [a, b, c, a, c, d]);
  return { groups: [{ name: "Furniture", color: [180, 120, 60], positions, indices }] };
};

describe("SketchUp adapter", () => {
  it("writes a file that passes the integrity check and reads back in millimetres", () => {
    const bytes = writeSkp(box());
    expect(checkIntegrity(bytes)).toBe(true);
    const read = readSkp(bytes);
    if (!read.ok) throw new Error(read.error);
    expect(skpImportSchema.safeParse(read.value).success).toBe(true);
    expect(read.value.height).toBeCloseTo(800, 0);
    expect(read.value.origin.x).toBeCloseTo(2500, 0);
    expect(read.value.origin.y).toBeCloseTo(3300, 0);
    const xs = read.value.outline.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1000, 0);
    const triangles = read.value.groups.reduce((n, g) => n + g.indices.length / 3, 0);
    expect(triangles).toBeGreaterThanOrEqual(12);
  });

  it("refuses bytes that are not a SketchUp file", () => {
    expect(readSkp(new Uint8Array([1, 2, 3, 4]))).toEqual({ ok: false, error: "corrupt" });
  });

  it("drops degenerate triangles and validates exports", () => {
    const flat: SkpExport = {
      groups: [
        { name: "x", color: [0, 0, 0], positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: [0, 1, 2] },
      ],
    };
    expect(checkIntegrity(writeSkp(flat))).toBe(true);
    expect(skpExportSchema.safeParse(box()).success).toBe(true);
    const bad = { groups: [{ ...box().groups[0], indices: [0, 1, 99] }] };
    expect(skpExportSchema.safeParse(bad).success).toBe(false);
    const many = { groups: Array.from({ length: MESH_LIMITS.groups + 1 }, () => box().groups[0]) };
    expect(skpExportSchema.safeParse(many).success).toBe(false);
  });

  it("outlines the footprint counter-clockwise and thins long hulls", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    expect(convexHull(square)).toEqual([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ]);
    expect(convexHull([{ x: 0, y: 0 }])).toHaveLength(1);
    const circle = Array.from({ length: 2000 }, (_, i) => ({
      x: Math.cos((i / 2000) * 2 * Math.PI),
      y: Math.sin((i / 2000) * 2 * Math.PI),
    }));
    expect(simplifiedHull(circle, 512).length).toBeLessThanOrEqual(512);
  });
});
