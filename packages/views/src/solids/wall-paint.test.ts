import type { Element, LevelId } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { at, houseElements, id, LEVEL, modelOf } from "../bim/house.fixture.ts";
import { levelRoomFaces } from "../bim/wall-faces.ts";
import { paintedAreas } from "../schedules/painted-areas.ts";
import { BIM_SOLIDS } from "./bim-solids.ts";
import { createSolidRegistry, deriveSolids, type Solid } from "./solids.ts";

const registry = createSolidRegistry(BIM_SOLIDS);
const withProps = (n: number, props: object, elements = houseElements()): Element[] =>
  elements.map((e) => (e.id === id(n) ? { ...e, props: { ...e.props, ...props } } : e));

const skinsOf = (elements: readonly Element[]): readonly Solid[] =>
  deriveSolids(modelOf(elements), registry).filter((s) => s.skin === true);
const range = (s: Solid | undefined, axis: number): [number, number] => {
  const v = (s?.mesh.positions ?? []).filter((_, i) => i % 3 === axis);
  return [Math.min(...v), Math.max(...v)];
};

describe("paint on wall faces (M10.12)", () => {
  it("finds the four inner faces of the room, one per wall", () => {
    const faces = levelRoomFaces(modelOf(houseElements()), LEVEL).get(id(30)) ?? [];
    expect(faces.map((f) => f.wall.element.id).sort()).toEqual([id(10), id(11), id(12), id(13)]);
    // The house turns counter-clockwise, so the room is on the left of every wall.
    expect(new Set(faces.map((f) => f.side))).toEqual(new Set(["left"]));
    expect(faces.find((f) => f.wall.element.id === id(10))).toMatchObject({ from: 75, to: 4925 });
  });

  it("paints one wall of the room only, over the room's own wall material", () => {
    const one = skinsOf(withProps(30, { wallMaterials: { [id(12)]: "tile-23" } }));
    expect(one).toHaveLength(1);
    expect(range(one[0], 1)).toEqual([3922, 3924]);
    const both = withProps(30, {
      wallMaterial: "white-paint",
      wallMaterials: { [id(12)]: "tile-23" },
    });
    const skins = skinsOf(both);
    expect(skins).toHaveLength(4);
    expect(new Set(skins.map((s) => JSON.stringify(s.color))).size).toBe(2);
  });

  it("paints the facade outside, with the window's hole left open", () => {
    const [skin, ...rest] = skinsOf(withProps(11, { rightMaterial: "white-paint" }));
    expect(rest).toHaveLength(0);
    expect(range(skin, 0)).toEqual([5076, 5078]);
    expect(range(skin, 1)).toEqual([-75, 4075]);
    // Two piers, a piece under the sill and one over the head, eight corners each.
    expect((skin?.mesh.positions.length ?? 0) / 3 / 8).toBe(4);
  });

  it("leaves to the room the inner side it paints", () => {
    const wall = withProps(11, { leftMaterial: "white-paint" });
    expect(skinsOf(wall)).toHaveLength(1);
    const room = withProps(30, { wallMaterials: { [id(11)]: "tile-23" } }, wall);
    const skins = skinsOf(room);
    // What is left of the side are the two ends hidden in the corners.
    expect(
      skins.filter((s) => s.source === id(11)).every((s) => range(s, 1)[1] - range(s, 1)[0] < 4200),
    ).toBe(true);
    expect(skins.some((s) => s.source === id(30))).toBe(true);
  });

  it("splits one long face between two walls in line", () => {
    const [first, ...others] = houseElements();
    const split = [
      { ...(first as Element), props: { ...first?.props, end: { x: 3000, y: 0 } } },
      { ...(first as Element), id: id(40), props: { ...first?.props, start: { x: 3000, y: 0 } } },
      ...others,
    ];
    const faces = levelRoomFaces(modelOf(split), LEVEL).get(id(30)) ?? [];
    const part = (n: number) => faces.find((f) => f.wall.element.id === id(n));
    expect(part(10)).toMatchObject({ from: 75, to: 3000 });
    expect(part(40)).toMatchObject({ from: 0, to: 1925 });
  });

  it("covers a whole element with its finish, glass excepted", () => {
    const solids = deriveSolids(modelOf(withProps(21, { finish: "white-paint" })), registry);
    const window = solids.filter((s) => s.source === id(21));
    expect(window.map((s) => [s.material, s.color !== undefined])).toEqual([
      ["glass", false],
      ["frame", true],
    ]);
  });

  it("sums the painted faces", () => {
    const areas = paintedAreas(
      modelOf(
        withProps(30, { wallMaterial: "white-paint", wallMaterials: { [id(12)]: "tile-23" } }),
      ),
    );
    expect(areas.get("wall:tile-23")).toBeCloseTo(4.85 * 2.8);
    expect(areas.get("wall:white-paint")).toBeCloseTo((4.85 + 3.85 * 2) * 2.8);
  });
});

describe("one storey without its lid (M10.20)", () => {
  it("drops ceilings and upper slabs, keeps walls whole and stops the elevator at the top", () => {
    const ring = [
      { x: 0, y: 0 },
      { x: 5000, y: 0 },
      { x: 5000, y: 4000 },
    ];
    const model = modelOf([
      ...houseElements(),
      at(50, "ceiling", { boundary: ring, thickness: 15, offset: 2600 }),
      at(51, "slab", { boundary: ring, thickness: 120, offset: 2920 }),
      at(52, "elevator", {
        position: { x: 9000, y: 0 },
        rotation: 0,
        width: 1600,
        depth: 1650,
        wall: 150,
        doorWidth: 800,
        doorHeight: 2100,
        height: 9000,
      }),
    ]);
    const solids = deriveSolids(model, registry, { levels: new Set<LevelId>([LEVEL]), open: true });
    const sources = new Set(solids.map((s) => s.source));
    expect([sources.has(id(50)), sources.has(id(51)), sources.has(id(31))]).toEqual([
      false,
      false,
      true,
    ]);
    const top = (n: number): number =>
      Math.max(...solids.filter((s) => s.source === id(n)).map((s) => range(s, 2)[1]));
    expect(top(10)).toBe(2800);
    expect(top(52)).toBe(2800);
    expect(solids.every((s) => s.level === LEVEL)).toBe(true);
  });
});
