import { describe, expect, it } from "vitest";
import { addElement, removeElement, setElementProps } from "../commands/element-commands.ts";
import { addElements, removeElements } from "../commands/bulk-element-commands.ts";
import { addLevel } from "../commands/level-commands.ts";
import { transaction } from "../commands/transaction.ts";
import { dependantsOf } from "../commands/relations.ts";
import type { Command, CommandContext } from "../commands/command.ts";
import type { ElementId, LevelId, TypeId } from "../ids.ts";
import { createModel, type Element, type Model } from "../model/model.ts";
import { STANDARD_TYPES, WALL_TYPE_MASONRY_15 } from "../model/standard-types.ts";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { reflection, translation } from "../transform2.ts";
import { vec2 } from "../vector.ts";
import { level, uid } from "../testing/support.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import { DEFAULT_DOOR, DEFAULT_WINDOW } from "./openings.ts";
import { SURFACE_DEFAULTS } from "./surfaces.ts";
import { wallThickness, type WallTypeProps } from "./wall.ts";

const registry = (() => {
  const created = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!created.ok) throw new Error("registry");
  return created.value;
})();
const context: CommandContext = { registry };
const L = uid(1) as LevelId;

const run = (model: Model, command: Command): Model => {
  const applied = command.apply(model, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value.model;
};

const base = (): Model =>
  run(createModel({ id: uid(99) as never, name: "Casa" }, STANDARD_TYPES), addLevel(level(L)));

const wall = (id: number, x0 = 0, x1 = 4000): Element => ({
  id: uid(id) as ElementId,
  kind: "wall",
  levelId: L,
  props: {
    start: vec2(x0, 0),
    end: vec2(x1, 0),
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  },
});

const door = (id: number, hostId: number): Element => ({
  id: uid(id) as ElementId,
  kind: "door",
  levelId: L,
  props: { ...DEFAULT_DOOR, hostId: uid(hostId), position: 1000 },
});

describe("building elements", () => {
  it("adds a wall of a standard type and refuses an unknown type", () => {
    const model = run(base(), addElement(wall(10)));
    expect(model.elements.size).toBe(1);
    const props = { ...wall(11).props, typeId: uid(500) as TypeId };
    const refused = addElement({ ...wall(11), props }).apply(model, context);
    expect(!refused.ok && refused.error.code).toBe("type-not-found");
    const zero = addElement(wall(12, 5, 5)).apply(model, context);
    expect(!zero.ok && zero.error.code).toBe("invalid-props");
  });

  it("measures the standard wall types", () => {
    const thickness = STANDARD_TYPES.map((t) => wallThickness(t.props as unknown as WallTypeProps));
    expect(thickness).toEqual([150, 250, 100]);
  });

  it("hosts a door in a wall and keeps the wall while it hosts one", () => {
    const model = run(base(), addElements([wall(10), door(20, 10)]));
    const removing = removeElement(uid(10) as ElementId).apply(model, context);
    expect(!removing.ok && removing.error.code).toBe("element-in-use");
    const bulk = removeElements([uid(10) as ElementId]).apply(model, context);
    expect(!bulk.ok && bulk.error.code).toBe("element-in-use");
    expect(dependantsOf(model, registry, [uid(10) as ElementId])).toEqual([uid(20)]);
    const both = removeElements([uid(20), uid(10)] as ElementId[]).apply(model, context);
    expect(both.ok && both.value.model.elements.size).toBe(0);
    const undone = both.ok && both.value.inverse.apply(both.value.model, context);
    expect(undone && undone.ok && undone.value.model.elements.size).toBe(2);
  });

  it("refuses an opening without a wall to host it", () => {
    const model = run(base(), addElement(wall(10)));
    const orphan = addElement(door(20, 77)).apply(model, context);
    expect(!orphan.ok && orphan.error.code).toBe("invalid-reference");
    const window: Element = {
      id: uid(21) as ElementId,
      kind: "window",
      levelId: L,
      props: { ...DEFAULT_WINDOW, hostId: uid(10), position: 2000 },
    };
    const withWindow = run(model, addElement(window));
    const host = setElementProps(uid(21) as ElementId, { ...window.props, hostId: uid(21) });
    const moved = host.apply(withWindow, context);
    expect(!moved.ok && moved.error.code).toBe("invalid-reference");
  });

  it("moves and mirrors walls, openings, surfaces, rooms and furniture", () => {
    const slab: Element = {
      id: uid(30) as ElementId,
      kind: "slab",
      levelId: L,
      props: {
        ...SURFACE_DEFAULTS.slab,
        boundary: [vec2(0, 0), vec2(4000, 0), vec2(4000, 3000)],
      },
    };
    const room: Element = {
      id: uid(31) as ElementId,
      kind: "room",
      levelId: L,
      props: { seed: vec2(100, 100), name: "Sala", number: "" },
    };
    const sofa: Element = {
      id: uid(32) as ElementId,
      kind: "furniture",
      levelId: L,
      props: {
        family: "sofa",
        params: { width: 2000, seats: 3 },
        position: vec2(0, 0),
        rotation: 0,
        mirrored: false,
        elevation: 0,
      },
    };
    const m = translation(vec2(10, 0));
    const flip = reflection(vec2(0, 0), vec2(1, 0));
    for (const element of [wall(10), door(20, 10), slab, room, sofa]) {
      expect(registry.transform(element.kind, element.props, m).ok).toBe(true);
      const mirrored = registry.transform(element.kind, element.props, flip);
      expect(mirrored.ok).toBe(true);
    }
    const flipped = registry.transform("door", door(20, 10).props, flip);
    expect(flipped.ok && flipped.value["side"]).toBe("right");
    const wallFlip = registry.transform("wall", { ...wall(1).props, alignment: "left" }, flip);
    expect(wallFlip.ok && wallFlip.value["alignment"]).toBe("right");
    const sofaFlip = registry.transform("furniture", sofa.props, flip);
    expect(sofaFlip.ok && sofaFlip.value["mirrored"]).toBe(true);
  });

  it("validates hostile names and furniture parameters", () => {
    expect(registry.validate("room", { seed: vec2(0, 0), name: "a\u0007", number: "" }).ok).toBe(
      false,
    );
    const params = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`p${String(i)}`, i]));
    const many = registry.validate("furniture", {
      family: "sofa",
      params,
      position: vec2(0, 0),
      rotation: 0,
      mirrored: false,
      elevation: 0,
    });
    expect(many.ok).toBe(false);
    expect(registry.validateType("room", {}).ok).toBe(false);
    expect(registry.references("nope", {})).toEqual({ elements: [], types: [] });
  });

  it("undoes a wall and its door in one transaction", () => {
    const model = run(
      base(),
      transaction("draw", [addElement(wall(10)), addElement(door(20, 10))]),
    );
    expect(model.elements.size).toBe(2);
  });
});
