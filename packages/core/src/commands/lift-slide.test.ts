import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BIM_ELEMENT_DEFINITIONS } from "../bim/bim-elements.ts";
import { DEFAULT_DOOR } from "../bim/openings.ts";
import { createDocument } from "../document.ts";
import type { ElementId, LevelId } from "../ids.ts";
import type { Element, Model } from "../model/model.ts";
import { WALL_TYPE_MASONRY_15 } from "../model/standard-types.ts";
import { STANDARD_TYPES } from "../model/standard-types.ts";
import { createModel } from "../model/model.ts";
import { newProjectId } from "../ids.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { level, toPlain, uid } from "../testing/support.ts";
import { rotation, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { addElements } from "./bulk-element-commands.ts";
import { addLevel } from "./level-commands.ts";
import { liftElements, transformElements } from "./transform-commands.ts";

const made = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
if (!made.ok) throw new Error("registry");
const [WALL_ID, DOOR_ID, ROOM_ID] = [uid(2), uid(3), uid(4)] as [ElementId, ElementId, ElementId];

const element = (id: ElementId, kind: string, props: object): Element => ({
  id,
  kind,
  levelId: uid(1) as LevelId,
  props: props as Element["props"],
});

/** A 5 m wall along x with a door 2 m from its start, and a room. */
const setup = () => {
  const document = createDocument(createModel({ id: newProjectId(), name: "p" }, STANDARD_TYPES), {
    registry: made.value,
  });
  document.execute(addLevel(level(uid(1))));
  document.execute(
    addElements([
      element(WALL_ID, "wall", {
        start: vec2(0, 0),
        end: vec2(5000, 0),
        typeId: WALL_TYPE_MASONRY_15,
        height: 2800,
        baseOffset: 0,
        alignment: "center",
      }),
      element(DOOR_ID, "door", { ...DEFAULT_DOOR, hostId: WALL_ID, position: 2000 }),
      element(ROOM_ID, "room", { seed: vec2(100, 100), name: "Sala", number: "" }),
    ]),
  );
  return document;
};
const prop = (model: Model, id: ElementId, key: string): unknown =>
  model.elements.get(id)?.props[key];

describe("lifting elements (M10.8)", () => {
  it("adds to each element's own height, leaving those without one, and undoes", () => {
    const document = setup();
    const before = toPlain(document.model());
    expect(document.execute(liftElements([WALL_ID, ROOM_ID], 450)).ok).toBe(true);
    expect(prop(document.model(), WALL_ID, "baseOffset")).toBe(450);
    document.undo();
    expect(toPlain(document.model())).toEqual(before);
  });

  it("refuses what has no height, unknown elements and heights out of range", () => {
    const document = setup();
    expect(document.execute(liftElements([ROOM_ID], 100)).ok).toBe(false);
    expect(document.execute(liftElements([uid(9) as ElementId], 100)).ok).toBe(false);
    expect(document.execute(liftElements([WALL_ID], 1e12)).ok).toBe(false);
  });
});

describe("moving an opening without its wall (M10.8)", () => {
  it("slides along the wall and stops at its ends, whatever the move", async () => {
    const half = DEFAULT_DOOR.width / 2;
    const shift = fc.integer({ min: -9000, max: 9000 });
    await fc.assert(
      fc.property(shift, shift, (dx, dy) => {
        const document = setup();
        expect(document.execute(transformElements([DOOR_ID], translation(vec2(dx, dy)))).ok).toBe(
          true,
        );
        const wanted = Math.min(Math.max(2000 + dx, half), 5000 - half);
        expect(prop(document.model(), DOOR_ID, "position")).toBeCloseTo(wanted);
        document.undo();
        expect(prop(document.model(), DOOR_ID, "position")).toBe(2000);
      }),
      { numRuns: 40 },
    );
  });

  it("keeps its place when the wall goes with it", () => {
    const document = setup();
    document.execute(transformElements([WALL_ID, DOOR_ID], rotation(vec2(0, 0), 1)));
    expect(prop(document.model(), DOOR_ID, "position")).toBe(2000);
  });
});
