import { describe, expect, it } from "vitest";
import { createDefinitionRegistry } from "../registry/registry.ts";
import { addElements, removeElements } from "../commands/bulk-element-commands.ts";
import { addLevel } from "../commands/level-commands.ts";
import { transaction } from "../commands/transaction.ts";
import { copyElements, transformElements } from "../commands/transform-commands.ts";
import type { ElementId, LevelId, ProjectId } from "../ids.ts";
import { createModel, type Element, type Model } from "../model/model.ts";
import { STANDARD_TYPES, WALL_TYPE_MASONRY_15 } from "../model/standard-types.ts";
import { reflection, translation } from "../transform2.ts";
import { mm } from "../units.ts";
import { vec2 } from "../vector.ts";
import { BIM_ELEMENT_DEFINITIONS } from "./bim-elements.ts";
import { DEFAULT_DOOR } from "./openings.ts";
import { roomSchema } from "./room.ts";

const LEVEL = "00000000-0000-4000-8000-0000000000aa" as LevelId;
const id = (n: number): ElementId =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}` as ElementId;

const made = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
if (!made.ok) throw new Error("registry");
const context = { registry: made.value };

const element = (n: number, kind: string, props: object): Element => ({
  id: id(n),
  kind,
  levelId: LEVEL,
  props: props as Element["props"],
});
const wall = (n: number, x: number, more = {}): Element =>
  element(n, "wall", {
    start: vec2(x, 0),
    end: vec2(x, 4000),
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
    ...more,
  });

const model = (): Model => {
  const base = createModel({ id: id(99) as unknown as ProjectId, name: "p" }, STANDARD_TYPES);
  const applied = transaction("m", [
    addLevel({ id: LEVEL, name: "T", elevation: mm(0) }),
    addElements([
      wall(1, 0, { leftMaterial: "white-paint" }),
      wall(2, 5000),
      element(3, "room", {
        seed: vec2(2000, 2000),
        name: "Sala",
        number: "",
        wallMaterials: { [id(1)]: "tile-23", [id(2)]: "white-paint" },
      }),
      element(4, "door", { ...DEFAULT_DOOR, hostId: id(1), position: 1000 }),
    ]),
  ]).apply(base, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value.model;
};

const run = (m: Model, command: ReturnType<typeof addElements>) => {
  const applied = command.apply(m, context);
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value;
};

describe("materials on faces (M10.12, ADR-069)", () => {
  it("forgets a wall's paint when the wall is removed, and undo and redo agree", () => {
    const before = model();
    const removed = run(before, removeElements([id(4), id(1)]));
    const room = (m: Model) => m.elements.get(id(3))?.props["wallMaterials"];
    expect(room(removed.model)).toEqual({ [id(2)]: "white-paint" });
    expect(removed.changes.elements.updated).toEqual([id(3)]);
    const undone = run(removed.model, removed.inverse);
    expect(new Map(undone.model.elements)).toEqual(before.elements);
    const redone = run(undone.model, undone.inverse);
    expect(new Map(redone.model.elements)).toEqual(removed.model.elements);
    const bare = run(removed.model, removeElements([id(2)]));
    expect("wallMaterials" in (bare.model.elements.get(id(3))?.props ?? {})).toBe(false);
  });

  it("follows the copied walls, doors included, whatever the order of the selection", () => {
    let n = 50;
    const newId = (): ElementId => id((n += 1));
    const far = [translation(vec2(20_000, 0))];
    const { command, copies } = copyElements([id(4), id(3), id(1)], far, newId);
    const { elements } = run(model(), command).model;
    const [door, room, copy] = copies.map((c) => elements.get(c)?.props);
    expect(copy).toBeDefined();
    expect(door?.["hostId"]).toBe(copies[2]);
    expect(room?.["wallMaterials"]).toEqual({ [copies[2] as ElementId]: "tile-23" });
  });

  it("swaps a wall's sides in a mirror", () => {
    const mirrored = run(model(), transformElements([id(1)], reflection(vec2(0, 0), vec2(0, 1))));
    const props = mirrored.model.elements.get(id(1))?.props;
    expect(props?.["rightMaterial"]).toBe("white-paint");
    expect(props?.["leftMaterial"]).toBeUndefined();
  });

  it("reads rooms from older files and refuses ids that are not walls'", () => {
    const old = { seed: vec2(0, 0), name: "Sala", number: "" };
    expect(roomSchema.safeParse(old).success).toBe(true);
    expect(roomSchema.safeParse({ ...old, wallMaterials: { a: "x" } }).success).toBe(false);
  });
});
