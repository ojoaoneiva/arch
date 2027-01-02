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

  it("joins corners until a block with too many triangles fits, and refuses the hopeless", () => {
    // Forty slivers a millimetre apart, and one large face.
    const slivers = Array.from({ length: 40 }, (_, i) => {
      const x = i / 1000;
      return prim([x, 0, 0, x + 0.001, 0, 0, x, 0, 0.001], [0, 1, 2]);
    });
    const large = prim(triangle, [0, 1, 2]);
    const fits = collect([...slivers, large], [], { read: 100, keep: 20 });
    if (!fits.ok) throw new Error(fits.error);
    expect(fits.value[0]?.indices.length).toBeLessThanOrEqual(20 * 3);
    const apart = Array.from({ length: 9 }, () => large);
    expect(collect(apart, [], { read: 100, keep: 5 })).toEqual({ ok: false, error: "too-large" });
    expect(collect(apart, [], { read: 5, keep: 5 })).toEqual({ ok: false, error: "too-large" });
  });

  it("refuses too many materials and models with nothing to draw", () => {
    const many = Array.from({ length: MESH_LIMITS.groups + 1 }, (_, i) =>
      prim(triangle, [0, 1, 2], i),
    );
    expect(collect(many, [])).toEqual({ ok: false, error: "too-large" });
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
