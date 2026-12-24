import { describe, expect, it } from "vitest";
import type { View, ViewId } from "@grafita/core";
import { house, id, LEVEL } from "../bim/house.fixture.ts";
import { BIM_SOLIDS } from "../solids/bim-solids.ts";
import { createSolidRegistry } from "../solids/solids.ts";
import type { DrawingPrimitive, FillPrimitive, LinePrimitive } from "../primitives/primitives.ts";
import { deriveSection } from "./section-view.ts";
import { chainRings } from "./section-cut.ts";

const solids = createSolidRegistry(BIM_SOLIDS);

const view = (kind: "section" | "elevation", y: number): View => ({
  id: "00000000-0000-4000-8000-00000000aaaa" as ViewId,
  name: "Corte AA",
  kind,
  levelId: LEVEL,
  template: "general",
  style: "technical",
  scale: 50,
  hidden: [],
  line: { a: { x: -500, y }, b: { x: 5500, y } },
  depth: 8000,
});

const fills = (drawn: readonly DrawingPrimitive[]): FillPrimitive[] =>
  drawn.filter((p): p is FillPrimitive => p.kind === "fill");
const lines = (drawn: readonly DrawingPrimitive[], style: string): LinePrimitive[] =>
  drawn.filter((p): p is LinePrimitive => p.kind === "line" && p.style === style);

describe("sections and elevations", () => {
  it("fills what the section cuts: both side walls and the slab", () => {
    const drawn = deriveSection(house(), view("section", 2000), solids);
    const cut = fills(drawn);
    expect(cut.length).toBeGreaterThanOrEqual(3);
    const xs = cut.flatMap((f) => f.ring.map((p) => p.x));
    expect(Math.min(...xs)).toBeCloseTo(500 - 75, 0);
    expect(Math.max(...xs)).toBeCloseTo(5500 + 75, 0);
    // Heights: the walls reach 2800 mm.
    const zs = cut.flatMap((f) => f.ring.map((p) => p.y));
    expect(Math.max(...zs)).toBeCloseTo(2800, 0);
    expect(lines(drawn, "beyond").length).toBeGreaterThan(4);
  });

  it("sees the far wall but hides what the cut walls cover", () => {
    const drawn = deriveSection(house(), view("section", 2000), solids);
    const beyond = lines(drawn, "beyond");
    // Nothing beyond is drawn inside the cut side walls (they stand in front of everything).
    const insideCut = beyond.filter((l) => {
      const mx = (l.a.x + l.b.x) / 2;
      const mz = (l.a.y + l.b.y) / 2;
      return mx > 430 && mx < 570 && mz > 50 && mz < 2750;
    });
    expect(insideCut).toHaveLength(0);
  });

  it("an elevation from outside cuts nothing and draws only seen edges", () => {
    const drawn = deriveSection(house(), view("elevation", -1000), solids);
    expect(fills(drawn).filter((f) => f.tone === "cut" || f.tone === "cut-light")).toHaveLength(0);
    expect(lines(drawn, "beyond").length).toBeGreaterThan(4);
    expect(deriveSection(house(), { ...view("section", 0), line: undefined }, solids)).toEqual([]);
  });

  it("paints an elevation's faces by material, the farthest first (M5C.13)", () => {
    const drawn = deriveSection(house(), view("elevation", -1000), solids);
    const faces = fills(drawn);
    expect(faces.some((f) => f.tone === "facade")).toBe(true);
    // Every painted face comes before the first line, so the edges are drawn over them.
    const firstLine = drawn.findIndex((p) => p.kind === "line");
    expect(drawn.findIndex((p) => p.kind === "fill" && p.tone === "facade")).toBeLessThan(
      firstLine,
    );
  });

  it("fills only what is built: a cut sofa keeps a thin grey outline", () => {
    const drawn = deriveSection(house(), view("section", 2500), solids);
    const sofa = drawn.filter((p) => p.source === id(32));
    expect(sofa.length).toBeGreaterThan(0);
    expect(sofa.filter((p) => p.kind === "fill")).toHaveLength(0);
    expect(sofa.every((p) => p.kind === "line" && p.style === "object")).toBe(true);
    expect(fills(drawn).some((f) => f.source === id(13))).toBe(true);
  });

  it("chains loose segments into closed rings and drops open chains", () => {
    const square = [
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      [
        { x: 10, y: 10 },
        { x: 10, y: 0 },
      ],
      [
        { x: 10, y: 10 },
        { x: 0, y: 10 },
      ],
      [
        { x: 0, y: 10 },
        { x: 0, y: 0 },
      ],
      [
        { x: 50, y: 50 },
        { x: 60, y: 50 },
      ],
    ] as const;
    const rings = chainRings(square);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(4);
  });
});
