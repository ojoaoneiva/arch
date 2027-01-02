import { describe, expect, it } from "vitest";
import { type ElementId } from "@grafita/core";
import { box } from "@grafita/geometry";
import type { Solid } from "@grafita/views";
import { largestPanes, planeOfPane } from "./glass-planes.ts";

/** A pane along x at the depth `y`. */
const pane = (x: number, y: number, width: number): Solid => ({
  source: "w" as ElementId,
  material: "glass",
  mesh: box({ x, y }, { x: width, y: 10, z0: 0, z1: 2400 }),
});

describe("glass planes", () => {
  it("are one for the panes of a facade, and another for the facade behind", () => {
    const keys = [pane(0, 0, 1000), pane(3000, 0, 1500), pane(0, 5000, 1000)].map(
      (p) => planeOfPane(p)?.key,
    );
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it("point across the glass, in the scene's axes", () => {
    const normal = planeOfPane(pane(0, 0, 1000))?.normal ?? [0, 0, 0];
    expect(Math.abs(normal[2])).toBeCloseTo(1, 6);
  });

  it("are ranked by how much glass they have", () => {
    const solids = [pane(0, 0, 1000), pane(0, 5000, 900), pane(2000, 5000, 900)];
    expect(largestPanes(solids, 1)).toEqual([planeOfPane(pane(0, 5000, 900))?.key]);
    expect(largestPanes(solids, 0)).toEqual([]);
  });

  it("leave out what is not glass and panes without a face", () => {
    const wall: Solid = { ...pane(0, 0, 9000), material: "wall" };
    const empty: Solid = { ...pane(0, 0, 1), mesh: { positions: [], indices: [] } };
    const flat: Solid = { ...empty, mesh: { positions: [1, 1, 1], indices: [0, 0, 0] } };
    const broken: Solid = { ...empty, mesh: { positions: [], indices: [0, 1, 2] } };
    for (const solid of [empty, flat, broken]) expect(planeOfPane(solid)).toBeUndefined();
    expect(largestPanes([wall, empty, flat, broken], 4)).toEqual([]);
  });
});
