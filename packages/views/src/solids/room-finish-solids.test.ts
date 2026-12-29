import type { Element } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { houseElements, id, modelOf } from "../bim/house.fixture.ts";
import { BIM_SOLIDS } from "./bim-solids.ts";
import { createSolidRegistry } from "./solids.ts";

const registry = createSolidRegistry(BIM_SOLIDS);

const roomWith = (props: Record<string, unknown>): Element[] =>
  houseElements().map((e) => (e.kind === "room" ? { ...e, props: { ...e.props, ...props } } : e));

const solidsOf = (elements: readonly Element[]) => {
  const model = modelOf(elements);
  const room = model.elements.get(id(30));
  if (room === undefined) throw new Error("no room");
  return registry.solids(room, model);
};

const heights = (zs: readonly number[]): [number, number] => [Math.min(...zs), Math.max(...zs)];

describe("room finishes in 3D (M5B.21)", () => {
  it("adds nothing for a room without library finishes", () => {
    expect(solidsOf(houseElements())).toHaveLength(0);
  });

  it("lays the floor and paints the walls in the library's colours", () => {
    const solids = solidsOf(
      roomWith({ floorMaterial: "tile-48", wallMaterial: "white-paint", ceilingHeight: 2500 }),
    );
    const floor = solids.find((s) => s.material === "floor");
    const wall = solids.find((s) => s.material === "wall");
    expect(floor?.color).toEqual([0.9, 0.89, 0.86]);
    const z = (s: typeof floor) => heights((s?.mesh.positions ?? []).filter((_, i) => i % 3 === 2));
    expect(z(floor)).toEqual([0, 6]);
    expect(z(wall)).toEqual([6, 2500]);
  });

  it("leaves a gap in the paint where a door passes", () => {
    const solids = solidsOf(roomWith({ wallMaterial: "white-paint" }));
    // One box per stretch: two plain walls, two piers and a lintel at the door, two piers and the
    // pieces under and over the window.
    const corners = solids.flatMap((s) => (s.material === "wall" ? s.mesh.positions : []));
    expect(corners.length / 3 / 8).toBe(9);
  });
});

describe("room finishes from the content library (M8)", () => {
  it("lays a library material with its maps and closes the ceiling under its height", () => {
    const solids = solidsOf(
      roomWith({
        floorMaterial: "marble-carrara",
        ceilingMaterial: "plaster-white-rough",
        ceilingHeight: 2700,
      }),
    );
    const floor = solids.find((s) => s.material === "floor");
    const ceiling = solids.find((s) => s.material === "ceiling");
    expect(floor?.finish?.texture).toBe("marble-carrara");
    expect(ceiling?.finish?.texture).toBe("plaster-white-rough");
    const z = heights((ceiling?.mesh.positions ?? []).filter((_, i) => i % 3 === 2));
    expect(z).toEqual([2694, 2699]);
  });
});
