import type { MeshGroup } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { withoutBacks } from "./skp-backs.ts";

const corners = [0, 0, 0, 1000, 0, 0, 0, 1000, 0, 0, 0, 1000];
const group = (color: MeshGroup["color"], indices: number[]): MeshGroup => ({
  color,
  positions: corners,
  indices,
});
const wood = [170, 113, 49] as const;
const linen = [207, 203, 192] as const;
const back = [164, 178, 187] as const;
const white = [255, 255, 255] as const;

describe("one side per face (M11.15)", () => {
  it("keeps the front and drops the unpainted back", () => {
    const front = group(wood, [0, 1, 2, 0, 1, 3]);
    expect(withoutBacks([front, group(back, [0, 2, 1, 3, 1, 0])])).toEqual([front]);
  });

  it("keeps the back when only it was painted, and the first of two paints", () => {
    const only = group(wood, [0, 2, 1]);
    expect(withoutBacks([group(white, [0, 1, 2]), only])).toEqual([only]);
    const first = group(linen, [0, 1, 2]);
    expect(withoutBacks([first, group(wood, [2, 1, 0])])).toEqual([first]);
  });

  it("keeps faces that only one group has, with the corners they use", () => {
    const [, rest] = withoutBacks([group(wood, [0, 1, 2]), group(linen, [2, 1, 0, 0, 1, 3])]);
    expect(rest?.indices).toEqual([0, 1, 2]);
    expect(rest?.positions).toEqual([0, 0, 0, 1000, 0, 0, 0, 0, 1000]);
  });

  it("reads a corner the file left out as the origin, never as a hole in the numbers", () => {
    const broken: MeshGroup = { color: wood, positions: [5, 5, 5], indices: [0, 8, 9, 0, 9, 8] };
    const [rest] = withoutBacks([broken]);
    expect(rest?.positions.every(Number.isFinite)).toBe(true);
    expect(rest?.indices.length).toBe(3);
  });
});
