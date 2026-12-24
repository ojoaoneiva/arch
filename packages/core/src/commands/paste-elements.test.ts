import { describe, expect, it } from "vitest";
import { BIM_ELEMENT_DEFINITIONS } from "../bim/bim-elements.ts";
import { DEFAULT_DOOR } from "../bim/openings.ts";
import { STANDARD_TYPES, WALL_TYPE_MASONRY_15 } from "../model/standard-types.ts";
import { createModel } from "../model/model.ts";
import { createDocument } from "../document.ts";
import type { ElementId, LevelId } from "../ids.ts";
import type { Element } from "../model/model.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { level, uid } from "../testing/support.ts";
import { translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { addElements, removeElements } from "./bulk-element-commands.ts";
import { addLevel } from "./level-commands.ts";
import { pasteElements } from "./transform-commands.ts";

const levelId = uid(1) as LevelId;
const wall: Element = {
  id: uid(2) as ElementId,
  kind: "wall",
  levelId,
  props: {
    start: vec2(0, 0),
    end: vec2(4000, 0),
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  },
};
const door: Element = {
  id: uid(3) as ElementId,
  kind: "door",
  levelId,
  props: { ...DEFAULT_DOOR, hostId: wall.id, position: 1000 },
};

const setup = () => {
  const registry = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!registry.ok) throw new Error("registry");
  const doc = createDocument(createModel({ id: uid(99) as never, name: "Casa" }, STANDARD_TYPES), {
    registry: registry.value,
  });
  doc.execute(addLevel(level(levelId)));
  const added = doc.execute(addElements([wall, door]));
  if (!added.ok) throw new Error(JSON.stringify(added.error));
  return doc;
};

describe("paste (M5C.2)", () => {
  it("pastes a cut wall with its door, the door on the new wall, in one undo step", () => {
    const doc = setup();
    doc.execute(removeElements([wall.id, door.id]));
    expect(doc.model().elements.size).toBe(0);
    const { command, copies } = pasteElements([wall, door], translation(vec2(0, 2000)));
    expect(doc.execute(command).ok).toBe(true);
    const [newWall, newDoor] = copies.map((id) => doc.model().elements.get(id));
    expect(newWall?.props["start"]).toEqual(vec2(0, 2000));
    expect(newDoor?.props["hostId"]).toBe(copies[0]);
    doc.undo();
    expect(doc.model().elements.size).toBe(0);
  });

  it("keeps a pasted door on its wall when the wall stays", () => {
    const doc = setup();
    const { command, copies } = pasteElements([door], translation(vec2(0, 0)));
    expect(doc.execute(command).ok).toBe(true);
    expect(doc.model().elements.get(copies[0] as ElementId)?.props["hostId"]).toBe(wall.id);
  });
});
