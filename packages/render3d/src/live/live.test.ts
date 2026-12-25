import { describe, expect, it } from "vitest";
import { vec3, type ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import {
  autoQuality,
  integratedGpu,
  FULL_RESOLUTION,
  levelOf,
  nextResolution,
  type Resolution,
} from "./quality.ts";
import { batchSolids, joined, nearest } from "./solid-batches.ts";

const solid = (source: string, material: Solid["material"], extra: Partial<Solid> = {}): Solid => ({
  source: source as ElementId,
  mesh: box({ x: 0, y: 0 }, { x: 1000, y: 1000, z0: 0, z1: 1000 }),
  material,
  ...extra,
});

describe("live quality", () => {
  it("picks a level for the machine", () => {
    const discrete = { webgpu: true, maxTextureSize: 16384, integrated: false };
    expect(autoQuality(discrete)).toBe("high");
    expect(autoQuality({ ...discrete, integrated: true })).toBe("medium");
    expect(autoQuality({ ...discrete, webgpu: false })).toBe("medium");
    expect(autoQuality({ ...discrete, maxTextureSize: 4096 })).toBe("low");
    expect(levelOf("auto", discrete).post).toBe(true);
    expect(levelOf("low", discrete).grass).toBe(0);
  });

  it("tells integrated GPUs from discrete ones by name", () => {
    expect(integratedGpu("intel", "Intel(R) Iris(R) Xe Graphics")).toBe(true);
    expect(integratedGpu("intel", "Intel(R) Arc(TM) A770 Graphics")).toBe(false);
    expect(integratedGpu("amd", "AMD Radeon(TM) Graphics")).toBe(true);
    expect(integratedGpu("amd", "AMD Radeon RX 7800 XT")).toBe(false);
    expect(integratedGpu("nvidia", "NVIDIA GeForce RTX 4060")).toBe(false);
    expect(integratedGpu("", "")).toBe(false);
  });

  it("lowers the resolution after slow frames and raises it after quick ones", () => {
    let r: Resolution = FULL_RESOLUTION;
    r = nextResolution(r, 50);
    r = nextResolution(r, 50);
    expect(r.scale).toBe(1);
    r = nextResolution(r, 50);
    expect(r.scale).toBeCloseTo(0.85);
    for (let i = 0; i < 30; i++) r = nextResolution(r, 50);
    expect(r.scale).toBe(0.5);
    expect(nextResolution(r, 20)).toEqual({ ...r, slow: 0, fast: 0 });
    for (let i = 0; i < 30; i++) r = nextResolution(r, 8);
    expect(r.scale).toBeCloseTo(0.55);
    for (let i = 0; i < 300; i++) r = nextResolution(r, 8);
    expect(r.scale).toBe(1);
  });
});

describe("solid batches", () => {
  it("joins solids by material and keeps each triangle's element", () => {
    const solids = [
      solid("a", "wall"),
      solid("b", "wall"),
      solid("c", "glass"),
      solid("d", "wall", { pickThrough: true }),
      { ...solid("e", "wall"), mesh: { positions: [], indices: [] } },
    ];
    const batches = batchSolids(solids, (s) => s.material);
    expect(batches.map((b) => b.key)).toEqual(["wall", "glass", "wall|through"]);
    const [walls] = batches;
    expect(walls?.triangles).toBe(24);
    expect(walls?.sources[0]).toBe("a");
    expect(walls?.sources[12]).toBe("b");
    expect(batches[2]?.pickable).toBe(false);
  });

  it("lays geometries end to end", () => {
    const a = {
      positions: new Float32Array([1, 2, 3]),
      normals: new Float32Array([0, 1, 0]),
      uvs: new Float32Array([5, 6]),
    };
    const both = joined([a, a]);
    expect([...both.positions]).toEqual([1, 2, 3, 1, 2, 3]);
    expect([...both.uvs]).toEqual([5, 6, 5, 6]);
    expect(joined([]).normals.length).toBe(0);
  });

  it("finds the nearest points", () => {
    const points = [vec3(0, 0, 0), vec3(10, 0, 0), vec3(3, 0, 0)];
    expect(nearest(points, vec3(9, 0, 0), 2)).toEqual([vec3(10, 0, 0), vec3(3, 0, 0)]);
  });
});
