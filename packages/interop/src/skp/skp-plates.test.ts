import type { MeshGroup } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { withoutPlates } from "./skp-plates.ts";

/** A vertical rectangle facing south. */
const plate = (x0: number, x1: number, y: number, z1: number): MeshGroup => ({
  color: [251, 232, 127],
  positions: [x0, y, 0, x1, y, 0, x1, y, z1, x0, y, z1],
  indices: [0, 1, 2, 0, 2, 3],
});

/** A chair's worth of faces within a cube of 500 mm. */
const chair: MeshGroup = {
  color: [170, 113, 49],
  positions: [0, 0, 0, 500, 0, 0, 0, 500, 500],
  indices: Array.from({ length: 400 }, () => [0, 1, 2]).flat(),
};

describe("plates beside a block (M11.15)", () => {
  it("drops the maker's label and the backdrop", () => {
    expect(withoutPlates([chair, plate(700, 1700, 0, 250)])).toEqual([chair]);
    expect(withoutPlates([chair, plate(-2000, 2000, 900, 2400)])).toEqual([chair]);
  });

  it("keeps a flat face of the piece, and a block that is only plates", () => {
    const top = plate(0, 500, 250, 500);
    expect(withoutPlates([chair, top])).toEqual([chair, top]);
    const rug = [plate(0, 2000, 0, 5), plate(3000, 4000, 0, 5)];
    expect(withoutPlates(rug)).toEqual(rug);
  });
});
