/** A small house for tests: four walls, a door, a window, a room, a slab and a sofa. */
import {
  addElements,
  addLevel,
  BIM_ELEMENT_DEFINITIONS,
  createDefinitionRegistry,
  createModel,
  DEFAULT_DOOR,
  DEFAULT_WINDOW,
  mm,
  STANDARD_TYPES,
  transaction,
  vec2,
  WALL_TYPE_MASONRY_15,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type ProjectId,
  type Vec2,
} from "@grafita/core";

export const LEVEL = "00000000-0000-4000-8000-000000000001" as LevelId;
export const id = (n: number): ElementId =>
  `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}` as ElementId;

const wall = (n: number, start: Vec2, end: Vec2): Element => ({
  id: id(n),
  kind: "wall",
  levelId: LEVEL,
  props: {
    start,
    end,
    typeId: WALL_TYPE_MASONRY_15,
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  },
});

export const at = (n: number, kind: string, props: object): Element => ({
  id: id(n),
  kind,
  levelId: LEVEL,
  props: props as Readonly<Record<string, unknown>>,
});

export const houseElements = (): Element[] => [
  wall(10, vec2(0, 0), vec2(5000, 0)),
  wall(11, vec2(5000, 0), vec2(5000, 4000)),
  wall(12, vec2(5000, 4000), vec2(0, 4000)),
  wall(13, vec2(0, 4000), vec2(0, 0)),
  at(20, "door", { ...DEFAULT_DOOR, hostId: id(10), position: 1000 }),
  at(21, "window", { ...DEFAULT_WINDOW, hostId: id(11), position: 2000 }),
  at(30, "room", { seed: vec2(2500, 2000), name: "Sala", number: "" }),
  at(31, "slab", {
    boundary: [vec2(0, 0), vec2(5000, 0), vec2(5000, 4000), vec2(0, 4000)],
    thickness: 120,
    offset: 0,
  }),
  at(32, "furniture", {
    family: "sofa",
    params: { seats: 3 },
    position: vec2(1000, 2500),
    rotation: 0,
    mirrored: false,
    elevation: 0,
  }),
];

export const house = (): Model => modelOf(houseElements());

/** A model on the test level holding `elements`. */
export const modelOf = (elements: readonly Element[]): Model => {
  const registry = createDefinitionRegistry(BIM_ELEMENT_DEFINITIONS);
  if (!registry.ok) throw new Error("registry");
  const base = createModel({ id: id(99) as unknown as ProjectId, name: "Casa" }, STANDARD_TYPES);
  const level = { id: LEVEL, name: "Térreo", elevation: mm(0) };
  const applied = transaction("house", [addLevel(level), addElements(elements)]).apply(base, {
    registry: registry.value,
  });
  if (!applied.ok) throw new Error(JSON.stringify(applied.error));
  return applied.value.model;
};
