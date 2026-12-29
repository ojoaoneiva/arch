import { addElements, newElementId, vec2, type Element } from "@grafita/core";
import { describe, expect, it } from "vitest";
import { grips3d } from "./grips3d.ts";
import { paintTarget } from "./paint-target.ts";
import { roomSession } from "./space-testing.ts";

const RING = [vec2(0, 0), vec2(6000, 0), vec2(6000, 4000), vec2(0, 4000)];

/** The room with one more element of `kind` on its level. */
const withElement = (kind: string, props: object) => {
  const { session, wall, room } = roomSession();
  const element = { id: newElementId(), kind, levelId: wall.levelId, props } as Element;
  expect(session.execute(addElements([element]))).toBe(true);
  const model = session.document.model();
  return { session, room, element: model.elements.get(element.id) as Element };
};

const surface = (thickness: number, offset: number) => ({ boundary: RING, thickness, offset });

describe("grips by kind of element (M10.9)", () => {
  it.each([
    ["slab", surface(120, 0), { x: 0, y: 0, z: 880 }, -1],
    ["ceiling", surface(20, 2500), { x: 0, y: 0, z: 3520 }, 1],
  ] as const)("moves the free face of a %s", (kind, props, at, way) => {
    const { session, element } = withElement(kind, props);
    const [grip] = grips3d(session.document.model(), element, 1000);
    expect(grip?.at).toEqual(at);
    expect(grip?.axis.z).toBe(way);
    if (grip === undefined) throw new Error("grip");
    expect(session.execute(grip.set(200))).toBe(true);
    expect(session.document.model().elements.get(element.id)?.props["thickness"]).toBe(200);
  });

  it("gives none to an element without a dimension to drag", () => {
    const { session, room } = roomSession();
    expect(grips3d(session.document.model(), room, 0)).toEqual([]);
  });
});

describe("what a lying face paints (M10.11)", () => {
  const look = (z: number) => ({ x: 0, y: 0, z });
  const inside = { x: 3000, y: 2000, z: 0 };

  it("paints the room's floor over a slab, and its ceiling from below", () => {
    const { session, room, element } = withElement("ceiling", surface(20, 2500));
    const model = session.document.model();
    const on = { source: element.id, level: undefined, point: inside };
    const below = paintTarget(model, { ...on, normal: look(-1) }, false);
    expect(below?.key).toBe(`${room.id}:ceilingMaterial`);
    const slab = withElement("slab", surface(120, 0));
    const top = paintTarget(
      slab.session.document.model(),
      { source: slab.element.id, level: undefined, point: inside, normal: look(1) },
      false,
    );
    expect(top?.key).toBe(`${slab.room.id}:floorMaterial`);
  });

  it("paints the slab itself where no room lies, and on its edge", () => {
    const { session, element } = withElement("slab", surface(120, 0));
    const model = session.document.model();
    const on = { source: element.id, level: undefined };
    const away = { x: 90_000, y: 0, z: 0 };
    for (const [point, normal] of [
      [away, look(1)],
      [inside, { x: 1, y: 0, z: 0 }],
      // Its underside is the ceiling of the level below: there is none.
      [inside, look(-1)],
    ] as const)
      expect(paintTarget(model, { ...on, point, normal }, false)?.key).toBe(`${element.id}:finish`);
  });
});
