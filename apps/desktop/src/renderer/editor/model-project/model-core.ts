/**
 * The circulation core of the reference floor (M5C.12), between the two apartments and not
 * symmetric: the hall and the stair landing, the U stair, the elevator closed by ordinary walls
 * (so its shaft reads as one poché with the building), the social area, a bathroom of each
 * apartment that reaches into the core, and the shafts. Measured on the design board like
 * model-plan.ts; the same coordinates.
 */
import { DEFAULT_DOOR, DEFAULT_ELEVATOR, DEFAULT_WINDOW } from "@grafita/core";
import { add, point, type Builder } from "./model-builder.ts";
import { placement, type PlanFurniture } from "./model-furniture.ts";
import {
  DEPTH,
  type PlanOpening,
  type PlanRoom,
  type PlanWall,
  type Segment,
  type WallKind,
} from "./model-plan.ts";

export const FLOOR_HEIGHT = 2950;

/** The board draws every window as fixed glass in two panes, a mullion between (M5C.12). */
export const PLAN_WINDOW = { ...DEFAULT_WINDOW, operation: "fixed", leaves: 2 } as const;

export const CORE_WALLS: readonly PlanWall[] = [
  { id: "facade", kind: "outer", start: [6193, 0], end: [10_807, 0] },
  { id: "stair-west", kind: "stair", start: [7512, 0], end: [7512, 4045] },
  { id: "stair-east", kind: "stair", start: [9492, 0], end: [9492, 3003] },
  { id: "landing", kind: "stair", start: [7512, 4045], end: [10_694, 4045] },
  { id: "social", kind: "stair", start: [6306, 5435], end: [6777, 5435] },
  { id: "lift-west", kind: "party", start: [7618, 5445], end: [7618, 7236] },
  { id: "lift-front-west", kind: "party", start: [7618, 5445], end: [8085, 5445] },
  { id: "lift-front-east", kind: "party", start: [8934, 5445], end: [9381, 5445] },
  { id: "lift-east", kind: "party", start: [9381, 5445], end: [9381, 7236] },
  { id: "core-top", kind: "party", start: [6306, 7236], end: [9381, 7236] },
  { id: "shaft-west", kind: "light", start: [8097, 7236], end: [8097, 8620] },
  { id: "middle", kind: "party", start: [8497, 7236], end: [8497, DEPTH] },
  { id: "shaft-east", kind: "light", start: [8898, 7236], end: [8898, 8620] },
  { id: "bath-west", kind: "partition", start: [6306, 8620], end: [8497, 8620] },
  { id: "bath-east", kind: "partition", start: [8497, 8620], end: [10_694, 8620] },
  { id: "bath-east-low", kind: "stair", start: [9381, 5870], end: [10_694, 5870] },
];

export const CORE_OPENINGS: readonly PlanOpening[] = [
  { kind: "window", wall: "facade", at: 2314, width: 726, side: "right", sill: 1000 },
  { kind: "door", wall: "stair-west", at: 3529, width: 800, side: "right", hinge: "end" },
  { kind: "door", wall: "landing", at: 2628, width: 800, side: "right", hinge: "end" },
  { kind: "door", wall: "bath-west", at: 481, width: 650, side: "right", hinge: "start" },
  { kind: "door", wall: "bath-east", at: 1716, width: 650, side: "right", hinge: "end" },
];

export const CORE_ROOMS: readonly PlanRoom[] = [
  { name: "HALL", seed: [6912, 2800], floor: "tile-48" },
  { name: "ESCADA", seed: [8498, 3390], floor: "tile-48" },
  { name: "CIRCULAÇÃO", seed: [8494, 4680], floor: "tile-48" },
  { name: "ÁREA SOCIAL", seed: [7000, 6130], floor: "tile-48" },
  { name: "BANHO", seed: [7158, 8020], floor: "tile-23" },
  { name: "BANHO", seed: [9939, 8020], floor: "tile-23" },
];

/** Where the hall, the social area, the lift and the shaft open onto the circulation. */
export const CORE_SEPARATORS: readonly Segment[] = [
  [6306, 4045, 7512, 4045],
  [7512, 2939, 10_694, 2939],
  [6777, 5435, 7618, 5435],
  [8085, 5445, 8934, 5445],
  [9381, 5445, 10_694, 5445],
];

const shaft = (at: readonly [number, number], width: number, depth: number, cross = 1) => ({
  family: "shaft",
  at,
  back: "S" as const,
  params: { width, depth, cross },
});

export const CORE_FURNITURE: readonly PlanFurniture[] = [
  { family: "toilet", at: [7700, 7643], back: "E" },
  { family: "washbasin", at: [7865, 8245], back: "E", params: { width: 400, depth: 350 } },
  { family: "washbasin", at: [6836, 7533], back: "S", params: { width: 450, depth: 350 } },
  { family: "shower", at: [9431, 7955], back: "S", params: { width: 950, depth: 1150 } },
  { family: "toilet", at: [9855, 6868], back: "W" },
  { family: "toilet", at: [10_198, 6293], back: "S" },
  {
    family: "cabinet",
    at: [6499, 6196],
    back: "W",
    params: { width: 703, depth: 125, height: 450 },
  },
  shaft([7026, 6709], 534, 303, 0),
  shaft([7017, 7022], 502, 147, 0),
  shaft([8274, 7948], 251, 1173),
  shaft([8722, 7948], 235, 1173),
  shaft([10_034, 5570], 1037, 422),
  shaft([10_085, 2290], 974, 1174),
];

/** The U stair: up from the landing's east side, southwards, and back north on the west. */
export const STAIR = {
  start: point(8971, 2939),
  rotation: -Math.PI / 2,
  shape: "u",
  turn: "right",
  width: 845,
  risers: 18,
  riserHeight: FLOOR_HEIGHT / 18,
  tread: 235,
  firstFlight: 9,
} as const;

export const ELEVATOR = {
  ...DEFAULT_ELEVATOR,
  position: point(8498, 6328),
  width: 1530,
  depth: 1565,
  wall: 220,
  doorWidth: 850,
  height: FLOOR_HEIGHT,
  ownWalls: false,
} as const;

export type WallTypes = Readonly<Record<WallKind, string>>;

/** The core's walls and openings on `levelId`. */
export const coreWalls = (b: Builder, levelId: string, types: WallTypes): void => {
  const hosts = new Map(
    CORE_WALLS.map((w) => {
      const props = {
        start: point(w.start[0], w.start[1]),
        end: point(w.end[0], w.end[1]),
        typeId: types[w.kind],
        height: 2800,
        baseOffset: 0,
        alignment: "center",
      };
      return [w.id, add(b, "wall", props, levelId)];
    }),
  );
  for (const o of CORE_OPENINGS) {
    const base = o.kind === "door" ? DEFAULT_DOOR : PLAN_WINDOW;
    add(
      b,
      o.kind,
      {
        ...base,
        hostId: hosts.get(o.wall),
        position: o.at,
        width: o.width,
        side: o.side,
        ...(o.hinge === undefined ? {} : { hinge: o.hinge }),
        ...(o.sill === undefined ? {} : { sill: o.sill }),
      },
      levelId,
    );
  }
};

/** What the core holds on the pavimento tipo: rooms, the lift, the stair and the fittings. */
export const coreContents = (b: Builder, levelId: string): void => {
  for (const room of CORE_ROOMS)
    add(
      b,
      "room",
      { seed: point(...room.seed), name: room.name, number: "", floorMaterial: room.floor },
      levelId,
    );
  for (const [x0, y0, x1, y1] of CORE_SEPARATORS)
    add(b, "room-separator", { start: point(x0, y0), end: point(x1, y1) }, levelId);
  for (const piece of CORE_FURNITURE) add(b, "furniture", placement(piece, false), levelId);
  add(b, "elevator", ELEVATOR, levelId);
  add(b, "stair", STAIR, levelId);
  add(
    b,
    "text",
    { position: point(8038, 6188), text: "ELEVADOR", height: 175, rotation: 0, bold: true },
    levelId,
  );
};

/** The casa de máquinas on the roof, over the stair landing and the lift (board "Corte"). */
const MACHINE_ROOM = { x0: 7512, y0: 4045, x1: 9492, y1: 7236, height: 2600 } as const;
/** The lift pit under the ground floor, and its floor. */
const PIT = { x0: 7618, y0: 5445, x1: 9381, y1: 7236, depth: 1500 } as const;

const box = (r: { x0: number; y0: number; x1: number; y1: number }) => [
  point(r.x0, r.y0),
  point(r.x1, r.y0),
  point(r.x1, r.y1),
  point(r.x0, r.y1),
];

const ring = (
  b: Builder,
  corners: readonly ReturnType<typeof point>[],
  wall: { levelId: string; typeId: string; height: number; baseOffset: number },
): void => {
  corners.forEach((start, i) => {
    const end = corners[(i + 1) % corners.length] ?? start;
    const props = { start, end, typeId: wall.typeId, height: wall.height };
    add(b, "wall", { ...props, baseOffset: wall.baseOffset, alignment: "center" }, wall.levelId);
  });
};

/** The roof's machine room and the lift pit below the site (`roof`, `site` are level ids). */
export const coreEnds = (
  b: Builder,
  levels: { roof: string; site: string },
  types: WallTypes,
): void => {
  const room = MACHINE_ROOM;
  const top = { levelId: levels.roof, typeId: types.party, height: room.height, baseOffset: 0 };
  ring(b, box(room), top);
  add(b, "slab", { boundary: box(room), thickness: 150, offset: room.height + 150 }, levels.roof);
  add(
    b,
    "room",
    {
      seed: point(8502, 5640),
      name: "CASA DE MÁQUINAS",
      number: "",
      floorMaterial: "burnt-cement",
    },
    levels.roof,
  );
  const pit = {
    levelId: levels.site,
    typeId: types.party,
    height: PIT.depth + 500,
    baseOffset: -PIT.depth,
  };
  ring(b, box(PIT), pit);
  add(b, "slab", { boundary: box(PIT), thickness: 200, offset: -PIT.depth }, levels.site);
};
