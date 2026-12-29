import { describe, expect, it } from "vitest";
import { readGlb } from "./glb-read.ts";
import { compose, multiply } from "./glb-bounds.ts";
import { glbImportSchema } from "./glb-types.ts";

/** A GLB container around a JSON description and a BIN chunk of `bin` bytes. */
const glb = (json: unknown, bin = 12): Uint8Array => {
  let text = JSON.stringify(json);
  while (text.length % 4 !== 0) text += " ";
  const jsonBytes = new TextEncoder().encode(text);
  const total = 12 + 8 + jsonBytes.length + (bin > 0 ? 8 + bin : 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonBytes.length, true);
  view.setUint32(16, 0x4e4f534a, true);
  out.set(jsonBytes, 20);
  if (bin > 0) {
    view.setUint32(20 + jsonBytes.length, bin, true);
    view.setUint32(24 + jsonBytes.length, 0x004e4942, true);
  }
  return out;
};

/** A 2 m × 1 m × 0.5 m box (x, y up, z), offset to show the reader centres it. */
const box = (extra: Record<string, unknown> = {}, node: Record<string, unknown> = {}) => ({
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ mesh: 0, translation: [5, 1, 3], ...node }],
  meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
  accessors: [
    { componentType: 5126, count: 8, type: "VEC3", min: [-1, 0, -0.25], max: [1, 0.5, 0.25] },
  ],
  buffers: [{ byteLength: 12 }],
  ...extra,
});

describe("GLB import (M8, ADR-063)", () => {
  it("reads a model's footprint and height, centred, in millimetres", () => {
    const read = readGlb(glb(box()));
    expect(read.ok).toBe(true);
    if (!read.ok) return;
    expect(read.value.height).toBeCloseTo(500);
    const xs = read.value.outline.map((p) => p.x);
    const ys = read.value.outline.map((p) => p.y);
    expect([Math.min(...xs), Math.max(...xs)]).toEqual([-1000, 1000]);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([-250, 250]);
    expect(glbImportSchema.safeParse(read.value).success).toBe(true);
  });

  it("carries the nodes' scale and rotation into the footprint", () => {
    const half = Math.SQRT1_2;
    const turned = readGlb(glb(box({}, { rotation: [0, half, 0, half], scale: [2, 2, 2] })));
    expect(turned.ok && turned.value.height).toBeCloseTo(1000);
    const xs = turned.ok ? turned.value.outline.map((p) => p.x) : [];
    // A quarter turn about the vertical puts the 2 m side (×2) along the plan's y.
    expect(Math.max(...xs)).toBeCloseTo(500);
  });

  it("follows child nodes and their parents' matrices", () => {
    const tree = box({ nodes: [{ children: [1], scale: [3, 3, 3] }, { mesh: 0 }] });
    const read = readGlb(glb(tree));
    expect(read.ok && read.value.height).toBeCloseTo(1500);
  });

  it("refuses a broken container", () => {
    const bytes = glb(box());
    const wrong = bytes.slice();
    wrong[0] = 0;
    expect(readGlb(wrong)).toEqual({ ok: false, error: "corrupt" });
    expect(readGlb(bytes.slice(0, bytes.length - 4))).toEqual({ ok: false, error: "corrupt" });
    expect(readGlb(new Uint8Array(8))).toEqual({ ok: false, error: "corrupt" });
    expect(readGlb(glb(box(), 0))).toEqual({ ok: false, error: "corrupt" });
  });

  it("refuses anything outside the file", () => {
    expect(readGlb(glb(box({ buffers: [{ byteLength: 12, uri: "model.bin" }] })))).toEqual({
      ok: false,
      error: "external",
    });
    expect(readGlb(glb(box({ images: [{ uri: "https://example.org/a.png" }] })))).toEqual({
      ok: false,
      error: "external",
    });
  });

  it("refuses extensions that need a decoder", () => {
    const draco = box({ extensionsRequired: ["KHR_draco_mesh_compression"] });
    expect(readGlb(glb(draco))).toEqual({ ok: false, error: "unsupported" });
    const fine = box({ extensionsRequired: ["KHR_mesh_quantization", "EXT_texture_webp"] });
    expect(readGlb(glb(fine)).ok).toBe(true);
  });

  it("refuses cycles, bad descriptions, huge files and models with nothing to draw", () => {
    expect(readGlb(glb(box({ nodes: [{ children: [0], mesh: 0 }] })))).toEqual({
      ok: false,
      error: "corrupt",
    });
    expect(readGlb(glb({ asset: { version: "1.0" } }))).toEqual({ ok: false, error: "corrupt" });
    expect(
      readGlb(glb(box({ accessors: [{ componentType: 5126, count: 8, type: "VEC3" }] }))),
    ).toEqual({
      ok: false,
      error: "corrupt",
    });
    const many = box({ nodes: Array.from({ length: 20_001 }, () => ({})) });
    expect(readGlb(glb(many))).toEqual({ ok: false, error: "too-large" });
    expect(readGlb(new Uint8Array(33 * 1024 * 1024))).toEqual({ ok: false, error: "too-large" });
    const text = glb(box());
    text[20] = 0x7b;
    text[21] = 0x7b;
    expect(readGlb(text)).toEqual({ ok: false, error: "corrupt" });
  });

  it("reads quantized bounds stored as integers", () => {
    const quantized = box({
      accessors: [
        {
          componentType: 5122,
          normalized: true,
          count: 8,
          type: "VEC3",
          min: [-32767, 0, -8192],
          max: [32767, 16384, 8192],
        },
      ],
    });
    const read = readGlb(glb(quantized));
    expect(read.ok && read.value.height).toBeCloseTo(500, 0);
  });

  it("composes matrices like glTF (column-major)", () => {
    const m = compose({ translation: [1, 2, 3] });
    expect(multiply(m, compose({ scale: [2, 2, 2] }))[12]).toBe(1);
    expect(compose({ matrix: Array.from({ length: 16 }, (_, i) => i) })[5]).toBe(5);
  });
});
