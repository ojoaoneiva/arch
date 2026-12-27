import type { Solid } from "@grafita/views";
import { describe, expect, it } from "vitest";
import { growsGrass } from "./grass-scatter.ts";

const mesh = {
  positions: new Float32Array(),
  indices: new Uint32Array(),
} as unknown as Solid["mesh"];
const terrain = (texture?: string): Solid => ({
  source: "t" as Solid["source"],
  mesh,
  material: "terrain",
  ...(texture === undefined
    ? {}
    : { finish: { pattern: { kind: "none" }, sheen: "matte", relief: "smooth", texture } }),
});

describe("where blades grow (M9)", () => {
  it("grows them on the default lawn and on lawn covers, not on moss or a floor", () => {
    expect(growsGrass(terrain())).toBe(true);
    expect(growsGrass(terrain("lawn-bermuda"))).toBe(true);
    expect(growsGrass(terrain("moss"))).toBe(false);
    expect(growsGrass(terrain("burnt-cement"))).toBe(false);
    expect(growsGrass({ ...terrain(), material: "floor" })).toBe(false);
  });
});
