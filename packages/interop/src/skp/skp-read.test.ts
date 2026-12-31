import { MESH_LIMITS } from "@grafita/core";
import type { GlbPrimitive } from "openskp";
import { describe, expect, it } from "vitest";
import { collect, colorOf, centred } from "./skp-read.ts";

/** A stand-in for one baked OpenSKP primitive: metres, Y up. */
const prim = (positions: number[], indices: number[], materialIndex = 0): GlbPrimitive => ({
  positions: Float32Array.from(positions),
  normals: new Float32Array(positions.length),
  uvs: new Float32Array((positions.length / 3) * 2),
  indices: Uint32Array.from(indices),
  materialIndex,
  geomName: "g",
});

const triangle = [0, 0, 0, 1, 0, 0, 0, 1, 1];

describe("SketchUp reader", () => {
  it("reads material colours and falls back to grey", () => {
    expect(colorOf({ pbrMetallicRoughness: { baseColorFactor: [1, 0.5, 2, 1] } })).toEqual([
      255, 128, 255,
    ]);
    expect(colorOf({ pbrMetallicRoughness: { baseColorFactor: [Number.NaN, "x", -1] } })).toEqual([
      200, 200, 0,
    ]);
    expect(colorOf({ pbrMetallicRoughness: { baseColorFactor: [1] } })).toEqual(colorOf(undefined));
  });

  it("merges primitives of one material and converts to millimetres with Z up", () => {
    const result = collect(
      [prim(triangle, [0, 1, 2]), prim(triangle, [0, 1, 2]), prim([], [], 1)],
      [undefined],
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toHaveLength(1);
    expect(result.value[0]?.indices).toEqual([0, 1, 2, 3, 4, 5]);
    expect(result.value[0]?.positions.slice(6, 9)).toEqual([0, -1000, 1000]);
  });

  it("refuses models past the triangle limit and models with nothing to draw", () => {
    const huge = prim(
      triangle,
      Array.from({ length: (MESH_LIMITS.triangles + 1) * 3 }, () => 0),
    );
    expect(collect([huge], [])).toEqual({ ok: false, error: "too-large" });
    expect(collect([prim([], [])], [])).toEqual({ ok: false, error: "empty" });
    const line = {
      positions: [0, 0, 0, 1, 0, 0, 2, 0, 0],
      indices: [0, 1, 2],
      color: [0, 0, 0] as const,
    };
    expect(centred([line])).toEqual({ ok: false, error: "empty" });
  });

  it("centres the footprint and puts the lowest point at zero", () => {
    const group = {
      positions: [10, 10, 5, 30, 10, 5, 10, 50, 9],
      indices: [0, 1, 2],
      color: [0, 0, 0] as const,
    };
    const result = centred([group]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.origin).toEqual({ x: 20, y: 30, z: 5 });
    expect(result.value.height).toBe(4);
    expect(result.value.groups[0]?.positions.slice(0, 3)).toEqual([-10, -20, 0]);
  });

  it("centres a block with more vertices than a call takes arguments", () => {
    const positions = Array.from({ length: 200_000 * 3 }, (_, i) => (i % 3 === 0 ? i / 3 : 0));
    positions[5] = 40;
    positions[7] = 50;
    const result = centred([{ positions, indices: [0, 1, 2], color: [0, 0, 0] }]);
    if (!result.ok) throw new Error(result.error);
    expect(result.value.height).toBe(40);
    expect(result.value.origin.x).toBe(199_999 / 2);
  });
});
