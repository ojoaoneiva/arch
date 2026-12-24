/**
 * "Projeto modelo" (M5B.8): the design's base project as a model, opened from the File menu.
 * Two mirrored apartments (model-plan.ts) with walls of three types, doors, windows, rooms
 * named as on the board, the balcony railing, the floor slab, axes A–E and 1–4 and furniture;
 * since M5C.10 inside a building of seven typical floors (model-building.ts). Built as a
 * snapshot, so it opens like any project and goes through the same schema.
 */
import {
  DEFAULT_DOOR,
  DEFAULT_RAILING,
  DEFAULT_WINDOW,
  SNAPSHOT_VERSION,
  STANDARD_TYPES,
  type ModelSnapshot,
} from "@grafita/core";
import {
  AXES_X,
  AXES_Y,
  BALCONY,
  DEPTH,
  ENTRANCE,
  FURNITURE,
  LIVING_EDGE,
  OPENINGS,
  ROOMS,
  SHARED_WALLS,
  WALLS,
  WIDTH,
  type PlanOpening,
  type PlanWall,
  type WallKind,
} from "./model-plan.ts";
import { modelAnnotations } from "./model-annotations.ts";
import { add, LEVEL, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import { building, buildingLevels, FOOTPRINT } from "./model-building.ts";
import { modelSheets } from "./model-sheets.ts";
import { modelViews } from "./model-views.ts";

const PROJECT = uuid(1, 1);
const view = (n: number): string => uuid(4, n);
const TYPES: Readonly<Record<WallKind, string>> = {
  outer: uuid(2, 30),
  party: uuid(2, 22),
  partition: uuid(2, 13),
};
const layers = (core: number, finish: number) => [
  { material: "plaster", thickness: finish },
  { material: "masonry", thickness: core },
  { material: "plaster", thickness: finish },
];
const WALL_TYPES: ModelSnapshot["types"] = [
  {
    id: TYPES.outer,
    kind: "wall",
    name: "types.wall.masonry30",
    props: { layers: layers(260, 20) },
  },
  {
    id: TYPES.party,
    kind: "wall",
    name: "types.wall.masonry22",
    props: { layers: layers(180, 20) },
  },
  {
    id: TYPES.partition,
    kind: "wall",
    name: "types.wall.masonry13",
    props: { layers: layers(100, 15) },
  },
];

const flipSide = (side: "left" | "right") => (side === "left" ? "right" : "left");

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
  readonly side: string;
}

const openingOf = (b: Builder, o: PlanOpening, { hostId, at, side }: Placed): void => {
  const base = o.kind === "door" ? DEFAULT_DOOR : DEFAULT_WINDOW;
  add(b, o.kind, {
    ...base,
    hostId,
    position: at,
    width: o.width,
    side,
    ...(o.operation === undefined ? {} : { operation: o.operation }),
    ...(o.height === undefined ? {} : { height: o.height }),
    ...(o.sill === undefined ? {} : { sill: o.sill }),
  });
};

/** Where an opening goes in this unit; undefined when its wall is missing. */
const placed = (
  o: PlanOpening,
  walls: {
    readonly shared: ReadonlyMap<string, string>;
    readonly own: ReadonlyMap<string, string>;
  },
  mirror: boolean,
): Placed | undefined => {
  const shared = walls.shared.get(o.wall);
  const hostId = shared ?? walls.own.get(o.wall);
  if (hostId === undefined) return undefined;
  if (!mirror) return { hostId, at: o.at, side: o.side };
  // A shared wall is not mirrored: the opening moves along it and keeps its side.
  return shared === undefined
    ? { hostId, at: o.at, side: flipSide(o.side) }
    : { hostId, at: WIDTH - o.at, side: o.side };
};

const unit = (b: Builder, shared: ReadonlyMap<string, string>, mirror: boolean): void => {
  const own = new Map(WALLS.map((w) => [w.id, wallOf(b, w, mirror)]));
  for (const o of [...OPENINGS, ENTRANCE]) {
    const where = placed(o, { shared, own }, mirror);
    if (where !== undefined) openingOf(b, o, where);
  }
  contents(b, mirror);
};

/** Rooms, separators, the railing and the furniture of one unit. */
const contents = (b: Builder, mirror: boolean): void => {
  const x = (v: number) => (mirror ? WIDTH - v : v);
  for (const room of ROOMS)
    add(b, "room", {
      seed: point(x(room.seed[0]), room.seed[1]),
      name: room.name,
      number: "",
      floorMaterial: room.floor,
    });
  for (const edge of [BALCONY, LIVING_EDGE])
    add(b, "room-separator", {
      start: point(x(edge.from), edge.y),
      end: point(x(edge.to), edge.y),
    });
  add(b, "railing", {
    ...DEFAULT_RAILING,
    start: point(x(BALCONY.from), 0),
    end: point(x(BALCONY.to), 0),
  });
  for (const f of FURNITURE) {
    const turn = ((f.turn ?? 0) * Math.PI) / 2;
    add(b, "furniture", {
      family: f.family,
      params: f.params ?? {},
      position: point(x(f.at[0]), f.at[1]),
      rotation: mirror ? Math.PI - turn : turn,
      mirrored: mirror,
      elevation: 0,
    });
  }
};

/** The floor slab under both units and the core, to the outer faces of the outer walls. */
const slab = (b: Builder): void => {
  add(b, "slab", { boundary: FOOTPRINT, thickness: 150, offset: 0 });
};

const axes = (b: Builder): void => {
  const reach = 1500;
  for (const [label, x] of AXES_X)
    add(b, "grid-axis", { a: point(x, -reach), b: point(x, DEPTH + reach), label });
  for (const [label, y] of AXES_Y)
    add(b, "grid-axis", { a: point(-reach, y), b: point(WIDTH + reach, y), label });
};

/** The model project; `name` is the project's name in the interface language. */
export const modelProject = (name: string): ModelSnapshot => {
  const b = newBuilder();
  const hosts = new Map(SHARED_WALLS.map((w) => [w.id, wallOf(b, w, false)]));
  unit(b, hosts, false);
  unit(b, hosts, true);
  slab(b);
  axes(b);
  building(b, TYPES.party);
  for (const a of modelAnnotations(name)) add(b, a.kind, a.props);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: PROJECT, name },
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
