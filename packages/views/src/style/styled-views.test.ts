import { vec2, type Element, type LevelId, type Model, type Vec2, type View } from "@grafita/core";
import { area, pointInRing } from "@grafita/geometry";
import { describe, expect, it } from "vitest";
import type { DrawingPrimitive, FillPrimitive, LinePrimitive } from "../primitives/primitives.ts";
import { pickElement } from "../picking/pick.ts";
import { at, id, modelOf } from "../bim/house.fixture.ts";
import { house, LEVEL, planView, registries } from "../testing/view-testing.ts";
import { deriveView } from "../view/derive-view.ts";
import { PLAIN_FORMAT } from "../view/view-format.ts";

const derive = (patch: Partial<View>, model: Model = house()): readonly DrawingPrimitive[] =>
  deriveView(model, planView(patch), registries, PLAIN_FORMAT);

const pickInside = ({ ring, holes = [] }: FillPrimitive, p: Vec2): boolean =>
  pointInRing(p, ring) && !holes.some((hole) => pointInRing(p, hole));

const lines = (drawn: readonly DrawingPrimitive[], style: string) =>
  drawn.filter((p) => p.kind === "line" && p.style === style);
const fills = (drawn: readonly DrawingPrimitive[], tone: string): FillPrimitive[] =>
  drawn.filter((p): p is FillPrimitive => p.kind === "fill" && p.tone === tone);

const wall = (
  n: number,
  start: { x: number; y: number },
  end: { x: number; y: number },
): Element => {
  const known = [...house().elements.values()].find((e) => e.kind === "wall") as Element;
  return { ...known, id: id(n), props: { ...known.props, start, end } };
};

const section = (patch: Partial<View> = {}): Partial<View> => ({
  kind: "section",
  line: { a: vec2(-500, 2000), b: vec2(5500, 2000) },
  depth: 8000,
  ...patch,
});

describe("the joined cut", () => {
  it("draws walls meeting in L, T and X with one contour and no line between them", () => {
    const cross = modelOf([
      wall(10, vec2(0, 0), vec2(4000, 0)),
      wall(11, vec2(2000, 0), vec2(2000, 3000)),
      wall(12, vec2(0, 3000), vec2(4000, 3000)),
      wall(13, vec2(2000, 3000), vec2(2000, 5000)),
      wall(14, vec2(0, 0), vec2(0, 3000)),
    ]);
    const drawn = derive({ style: "soft" }, cross);
    const union = fills(drawn, "cut").filter((f) => f.style === "covered");
    expect(union).toHaveLength(1);
    // No contour runs through the solid: its middle is never inside a wall's own fill.
    const pieces = fills(drawn, "cut").filter((f) => f.style === "detail");
    const inside = lines(drawn, "outline").filter((l) => {
      if (l.kind !== "line") return false;
      const middle = vec2((l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2);
      const near = (dx: number, dy: number) =>
        pieces.some((f) => pickInside(f, vec2(middle.x + dx, middle.y + dy)));
      return near(1, 0) && near(-1, 0) && near(0, 1) && near(0, -1);
    });
    expect(inside).toHaveLength(0);
    expect(lines(drawn, "detail")).toHaveLength(0);
  });

  it("still picks the wall under the contour, and not the union", () => {
    const drawn = derive({ style: "presentation" });
    expect(pickElement(drawn, vec2(3000, 0), 20)).toBe(id(10));
    expect(pickElement(drawn, vec2(3000, 75), 20)).toBe(id(10));
    expect(lines(drawn, "covered").length).toBeGreaterThan(0);
  });

  it("joins wall and slab in a section and closes the ground around them", () => {
    const clear = { a: vec2(-500, 3500), b: vec2(5500, 3500) };
    const drawn = derive(section({ style: "soft", line: clear }));
    const union = fills(drawn, "cut").filter((f) => f.style === "covered");
    expect(union).toHaveLength(1);
    const ground = fills(drawn, "ground");
    expect(ground.length).toBeGreaterThan(0);
    // The room stays clear: no earth above the slab's underside, between the walls.
    expect(ground.every((g) => !pickInside(g, vec2(2500, 1000)))).toBe(true);
    expect(lines(drawn, "ground").length).toBeGreaterThan(0);
  });

  it("gives an elevation a ground line instead of the grey band", () => {
    const elevation = {
      kind: "elevation",
      line: { a: vec2(-500, -1000), b: vec2(5500, -1000) },
    } as const;
    expect(fills(derive({ ...elevation, style: "presentation" }), "ground")).toHaveLength(0);
    expect(lines(derive({ ...elevation, style: "presentation" }), "ground")).toHaveLength(1);
    expect(fills(derive(elevation), "ground")).toHaveLength(1);
  });

  it("draws an elevation's ground where its plane meets the terrain", () => {
    const at3 = (x: number, y: number, z: number) => ({ x, y, z });
    const terrain = {
      id: id(90),
      kind: "terrain",
      levelId: LEVEL,
      props: {
        points: [
          at3(-9000, -9000, 0),
          at3(9000, -9000, 900),
          at3(9000, 9000, 900),
          at3(-9000, 9000, 0),
        ],
        interval: 1000,
        boundary: [vec2(-9000, -9000), vec2(9000, -9000), vec2(9000, 9000), vec2(-9000, 9000)],
        setback: 0,
      },
    } as unknown as Element;
    const model = modelOf([wall(1, vec2(0, 0), vec2(4000, 0)), terrain]);
    const line = { a: vec2(-5000, -1000), b: vec2(5000, -1000) };
    const ground = lines(derive({ kind: "elevation", line, style: "soft" }, model), "ground");
    const heights = ground.flatMap((l) => (l.kind === "line" ? [l.a.y, l.b.y] : []));
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(500);
  });

  it("leaves the working styles as they were", () => {
    const drawn = derive({});
    expect(lines(drawn, "outline")).toHaveLength(0);
    expect(fills(drawn, "built")).toHaveLength(0);
    expect(derive({ style: "executive" })).toEqual(drawn);
  });
});

describe("what a style leaves out or tells apart", () => {
  const wet = () => {
    const elements = [...house().elements.values()].map((e) =>
      e.kind === "room"
        ? { ...e, props: { ...e.props, wetArea: true, floorMaterial: "tile-48" } }
        : e,
    );
    return modelOf([
      ...elements,
      at(40, "furniture", {
        family: "toilet",
        params: {},
        position: vec2(4000, 1000),
        rotation: 0,
        mirrored: false,
        elevation: 0,
      }),
    ]);
  };

  it("Suave has no floor pattern even in a wet area", () => {
    expect(lines(derive({}, wet()), "floor").length).toBeGreaterThan(0);
    expect(lines(derive({ style: "sage" }, wet()), "floor").length).toBeGreaterThan(0);
    expect(lines(derive({ style: "soft" }, wet()), "floor")).toHaveLength(0);
  });

  it("tells fixtures from furniture, swings from hatches, slabs as built area", () => {
    const drawn = derive({ style: "sage" }, wet());
    expect(fills(drawn, "fixture").every((f) => f.source === id(40))).toBe(true);
    expect(fills(drawn, "fixture").length).toBeGreaterThan(0);
    expect(fills(drawn, "object").every((f) => f.source === id(32))).toBe(true);
    expect(drawn.some((p) => p.kind === "arc" && p.style === "swing")).toBe(true);
    expect(fills(drawn, "built").map((f) => area(f.ring))).toEqual([20e6]);
  });
});

describe("each kind of element in a joined plan", () => {
  const column = at(41, "column", {
    position: vec2(2500, 2000),
    rotation: 0,
    shape: "rectangle",
    width: 300,
    depth: 300,
    height: 2800,
    baseOffset: 0,
    material: "concrete",
  });
  const ramp = at(42, "ramp", {
    start: vec2(0, 6000),
    end: vec2(5000, 6000),
    width: 1200,
    rise: 400,
  });
  const withAll = (...more: Element[]): Model => modelOf([...house().elements.values(), ...more]);

  it("joins a column to the cut, on its own when it stands free", () => {
    const union = fills(derive({ style: "soft" }, withAll(column)), "cut").filter(
      (f) => f.style === "covered",
    );
    expect(union.length).toBe(
      fills(derive({ style: "soft" }), "cut").filter((f) => f.style === "covered").length + 1,
    );
    expect(union.some((f) => Math.abs(area(f.ring) - 300 * 300) < 1)).toBe(true);
  });

  it("fills a ramp as built area under its lines", () => {
    const built = fills(derive({ style: "sage" }, withAll(ramp)), "built");
    expect(built.some((f) => f.source === id(42) && Math.abs(area(f.ring) - 6e6) < 1)).toBe(true);
  });

  it("leaves what is demolished out of the joined cut", () => {
    const gone = { ...wall(43, vec2(2500, 0), vec2(2500, 4000)), phase: "demolished" as const };
    const joined = (model: Model) =>
      fills(derive({ style: "soft" }, model), "cut")
        .filter((f) => f.style === "covered")
        .map((f) => Math.round(area(f.ring)));
    expect(joined(withAll(gone))).toEqual(joined(house()));
    expect(derive({ style: "soft" }, withAll(gone)).some((p) => p.source === id(43))).toBe(true);
  });
});

const UPPER = "00000000-0000-4000-8000-000000000002" as LevelId;
const TOP = "00000000-0000-4000-8000-000000000003" as LevelId;

/** The house, a garden wall outside it, and levels above holding a smaller room each. */
const storeys = (patch: object = {}): Model => {
  const garden = wall(50, vec2(8000, 0), vec2(8000, 4000));
  const base = modelOf([...house().elements.values(), garden]);
  const small = (n: number, levelId: LevelId): Element => ({
    ...at(n, "slab", {
      boundary: [vec2(0, 0), vec2(2000, 0), vec2(2000, 4000), vec2(0, 4000)],
      thickness: 120,
      offset: 0,
    }),
    levelId,
  });
  const ground = base.levels.get(LEVEL);
  if (ground === undefined) throw new Error("level");
  return {
    ...base,
    levels: new Map([
      [LEVEL, ground],
      [UPPER, { ...ground, id: UPPER, elevation: 3000 as never }],
      [TOP, { ...ground, id: TOP, elevation: 6000 as never, ...patch }],
    ]),
    elements: new Map([...base.elements, [id(60), small(60, UPPER)], [id(61), small(61, TOP)]]),
  };
};

describe("the levels below", () => {
  const below = (model: Model, patch: Partial<View> = {}) =>
    derive({ style: "sage", levelId: UPPER, showBelow: true, ...patch }, model).filter(
      (p) => p.style === "below",
    );

  it("shows what is built below only outside the open level", () => {
    const drawn = below(storeys()).filter((p): p is LinePrimitive => p.kind === "line");
    expect(drawn.length).toBeGreaterThan(0);
    // Nothing under the upper slab (x 0 to 2000).
    const under = drawn.filter(
      (l) =>
        (l.a.x + l.b.x) / 2 > 5 &&
        (l.a.x + l.b.x) / 2 < 1990 &&
        (l.a.y + l.b.y) / 2 > 5 &&
        (l.a.y + l.b.y) / 2 < 3995,
    );
    expect(under).toHaveLength(0);
    // The garden wall is seen; the sofa and the door inside the house are not.
    expect(drawn.some((l) => l.a.x > 7900)).toBe(true);
    expect(below(storeys()).every((p) => p.source === String(planView({}).id))).toBe(true);
  });

  it("is not picked, and is off when the view does not ask for it", () => {
    const model = storeys();
    const drawn = derive({ style: "sage", levelId: UPPER, showBelow: true }, model);
    expect(pickElement(drawn, vec2(8075, 2000), 5)).not.toBe(id(50));
    expect(below(model, { showBelow: undefined })).toHaveLength(0);
    expect(derive({ levelId: UPPER }, model)).toEqual(
      derive({ levelId: UPPER, showBelow: undefined }, model),
    );
  });

  it("draws a repeated level once, and not under its own copy", () => {
    const FOURTH = "00000000-0000-4000-8000-000000000004" as LevelId;
    const model = storeys({ repeats: UPPER });
    const ground = model.levels.get(LEVEL);
    if (ground === undefined) throw new Error("level");
    const levels = new Map(model.levels).set(FOURTH, {
      ...ground,
      id: FOURTH,
      elevation: 9000 as never,
    });
    const slabs = below({ ...model, levels }, { levelId: FOURTH }).filter(
      (p) => p.kind === "fill" && p.ring.every((q) => q.x <= 2000),
    );
    expect(slabs).toHaveLength(1);
    // Seen from the copy itself, only the ground floor is below.
    expect(below(model, { levelId: TOP }).filter((p) => p.kind === "fill")).toHaveLength(2);
  });
});
