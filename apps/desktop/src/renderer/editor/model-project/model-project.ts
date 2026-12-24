/**
 * "Projeto modelo" (M5B.8, M5C.12): the design's base project as a model, opened from the File
 * menu. Two mirrored apartments and the circulation core of the reference floor, with walls,
 * openings, rooms, railings, axes and furniture, inside a building of seven typical floors.
 * Built as a snapshot, so it opens like any project and goes through the same schema.
 */
import {
  DEFAULT_DOOR,
  DEFAULT_RAILING,
  SNAPSHOT_VERSION,
  STANDARD_TYPES,
  type ModelSnapshot,
} from "@grafita/core";
import { modelAnnotations } from "./model-annotations.ts";
import { add, LEVEL, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import { building, buildingLevels, TYPICAL_SLAB } from "./model-building.ts";
import { PLAN_WINDOW, type WallTypes } from "./model-core.ts";
import { FURNITURE, placement } from "./model-furniture.ts";
import {
  AXES_X,
  AXES_Y,
  DEPTH,
  OPENINGS,
  RAILINGS,
  ROOMS,
  SEPARATORS,
  SHARED_WALLS,
  WALLS,
  WIDTH,
  type PlanOpening,
  type PlanWall,
} from "./model-plan.ts";
import { modelSheets } from "./model-sheets.ts";
import { modelViews } from "./model-views.ts";

const PROJECT = uuid(1, 1);
/** The reference board's north points 22° to the left of the sheet's up. */
const NORTH = (22 * Math.PI) / 180;
const view = (n: number): string => uuid(4, n);
const TYPES: WallTypes = {
  outer: uuid(2, 30),
  party: uuid(2, 22),
  partition: uuid(2, 13),
  light: uuid(2, 10),
  stair: uuid(2, 15),
};
const layers = (core: number, finish: number) => [
  { material: "plaster", thickness: finish },
  { material: "masonry", thickness: core },
  { material: "plaster", thickness: finish },
];
const wallType = (id: string, cm: number, core: number, finish: number) => ({
  id,
  kind: "wall",
  name: `types.wall.masonry${String(cm)}`,
  props: { layers: layers(core, finish) },
});
const WALL_TYPES: ModelSnapshot["types"] = [
  wallType(TYPES.outer, 30, 260, 20),
  wallType(TYPES.party, 22, 180, 20),
  wallType(TYPES.partition, 13, 100, 15),
  wallType(TYPES.light, 10, 80, 10),
  wallType(TYPES.stair, 15, 120, 15),
];

const flip = <T extends string>(value: T, a: T, b: T): T => (value === a ? b : a);

const wallOf = (b: Builder, wall: PlanWall, mirror: boolean): string => {
  const x = (v: number) => (mirror ? WIDTH - v : v);
  return add(b, "wall", {
    start: point(x(wall.start[0]), wall.start[1]),
    end: point(x(wall.end[0]), wall.end[1]),
    typeId: TYPES[wall.kind],
    height: 2800,
    baseOffset: 0,
    alignment: "center",
  });
};

interface Placed {
  readonly hostId: string;
  readonly at: number;
  readonly side: "left" | "right";
  readonly hinge: "start" | "end";
}

const openingOf = (b: Builder, o: PlanOpening, { hostId, at, side, hinge }: Placed): void => {
  const base = o.kind === "door" ? DEFAULT_DOOR : PLAN_WINDOW;
  add(b, o.kind, {
    ...base,
    hostId,
    position: at,
    width: o.width,
    side,
    hinge,
    ...(o.operation === undefined ? {} : { operation: o.operation }),
    ...(o.height === undefined ? {} : { height: o.height }),
    ...(o.sill === undefined ? {} : { sill: o.sill }),
  });
};

/**
 * Where an opening goes in this unit. A mirrored wall runs the other way across, so the leaf
 * opens to its other side; a shared wall is not mirrored, so the opening moves along it and its
 * hinge changes ends instead.
 */
const placed = (
  o: PlanOpening,
  walls: {
    readonly shared: ReadonlyMap<string, string>;
    readonly own: ReadonlyMap<string, string>;
  },
  mirror: boolean,
): Placed => {
  const shared = walls.shared.get(o.wall);
  const hostId = shared ?? walls.own.get(o.wall);
  if (hostId === undefined) throw new Error(`Unknown model project wall: ${o.wall}`);
  const hinge = o.hinge ?? "start";
  if (!mirror) return { hostId, at: o.at, side: o.side, hinge };
  return shared === undefined
    ? { hostId, at: o.at, side: flip(o.side, "left", "right"), hinge }
    : { hostId, at: WIDTH - o.at, side: o.side, hinge: flip(hinge, "start", "end") };
};

const unit = (b: Builder, shared: ReadonlyMap<string, string>, mirror: boolean): void => {
  const own = new Map(WALLS.map((w) => [w.id, wallOf(b, w, mirror)]));
  for (const o of OPENINGS) openingOf(b, o, placed(o, { shared, own }, mirror));
  contents(b, mirror);
};

/** Rooms, separators, railings and furniture of one unit. */
const contents = (b: Builder, mirror: boolean): void => {
  const x = (v: number) => (mirror ? WIDTH - v : v);
  for (const room of ROOMS)
    add(b, "room", {
      seed: point(x(room.seed[0]), room.seed[1]),
      name: room.name,
      number: "",
      floorMaterial: room.floor,
    });
  for (const [x0, y0, x1, y1] of SEPARATORS)
    add(b, "room-separator", { start: point(x(x0), y0), end: point(x(x1), y1) });
  for (const [x0, y0, x1, y1] of RAILINGS)
    add(b, "railing", { ...DEFAULT_RAILING, start: point(x(x0), y0), end: point(x(x1), y1) });
  for (const piece of FURNITURE) add(b, "furniture", placement(piece, mirror));
};

/** The floor slab under both units and the core, to the outer faces of the outer walls. */
const slab = (b: Builder): void => {
  add(b, "slab", { boundary: TYPICAL_SLAB, thickness: 150, offset: 0 });
};

/** Bubbles 1,88 m past the axes; the line only from them to the building (design standard). */
const AXIS_REACH = 1660;
const AXIS_STUB = 1410;

const axes = (b: Builder): void => {
  const axis = (label: string, a: { x: number; y: number }, z: { x: number; y: number }) =>
    add(b, "grid-axis", { a, b: z, label, stub: AXIS_STUB });
  for (const [label, x] of AXES_X) axis(label, point(x, -AXIS_REACH), point(x, DEPTH + AXIS_REACH));
  for (const [label, y] of AXES_Y) axis(label, point(-AXIS_REACH, y), point(WIDTH + AXIS_REACH, y));
};

/** The model project; `name` is the project's name in the interface language. */
export const modelProject = (name: string): ModelSnapshot => {
  const b = newBuilder();
  const hosts = new Map(SHARED_WALLS.map((w) => [w.id, wallOf(b, w, false)]));
  unit(b, hosts, false);
  unit(b, hosts, true);
  slab(b);
  axes(b);
  building(b, TYPES);
  for (const a of modelAnnotations(name)) add(b, a.kind, a.props);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: PROJECT, name, north: NORTH },
    levels: buildingLevels(),
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES, ...WALL_TYPES],
    elements: b.elements,
    views: modelViews(view, LEVEL),
    sheets: modelSheets((n) => uuid(5, n), {
      plan: view(7),
      sections: [view(1), view(2)],
      elevations: [view(3), view(4), view(5)],
    }),
  };
};
