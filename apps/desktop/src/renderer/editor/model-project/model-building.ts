/**
 * The model project as a building (M5C.10, design boards "Visão geral do edifício" and
 * "Pavimentos explodidos"): the site with the modelled terrain and the entrance ramp, a ground
 * floor on pilotis, the pavimento tipo with the apartments and six more floors that repeat it
 * (ADR-055), and the roof slab with its parapet. The core behind the apartments' entrances
 * holds the hall, the elevator and a U stair; the ground floor has its own copy of it.
 *
 * Heights: 2.95 m from floor to floor (2.80 m walls on a 15 cm slab); the ground floor stands
 * 50 cm above the site, reached by a 6 m ramp at 8.33 %.
 */
import { DEFAULT_ELEVATOR, type ModelSnapshot } from "@grafita/core";
import { add, LEVEL, point, uuid, type Builder } from "./model-builder.ts";
import { AXES_X, AXES_Y, DEPTH, WIDTH } from "./model-plan.ts";

type Level = ModelSnapshot["levels"][number];

export const FLOOR_HEIGHT = 2950;
export const TYPICAL_FLOORS = 7;
const SITE = uuid(1, 10);
const GROUND = uuid(1, 11);
const ROOF = uuid(1, 12);
const GROUND_HEIGHT = 500;
const TIPO = GROUND_HEIGHT + FLOOR_HEIGHT;

/** Site, ground floor, the tipo and its repeats, roof: from the bottom up. */
export const buildingLevels = (): Level[] => [
  { id: SITE, name: "Implantação", elevation: 0 },
  { id: GROUND, name: "Térreo", elevation: GROUND_HEIGHT },
  { id: LEVEL, name: "1º pavimento (tipo)", elevation: TIPO },
  ...Array.from({ length: TYPICAL_FLOORS - 1 }, (_, i) => ({
    id: uuid(1, 20 + i),
    name: `${String(i + 2)}º pavimento`,
    elevation: TIPO + (i + 1) * FLOOR_HEIGHT,
    repeats: LEVEL,
  })),
  { id: ROOF, name: "Cobertura", elevation: TIPO + TYPICAL_FLOORS * FLOOR_HEIGHT },
];

const D = DEPTH;
/** The building's outline: the apartments and the core behind their entrances. */
export const FOOTPRINT = [
  point(-150, -150),
  point(WIDTH + 150, -150),
  point(WIDTH + 150, D + 150),
  point(10_250, D + 150),
  point(10_250, D + 1650),
  point(11_850, D + 1650),
  point(11_850, D + 5750),
  point(5150, D + 5750),
  point(5150, D + 1650),
  point(6750, D + 1650),
  point(6750, D + 150),
  point(-150, D + 150),
];

/** The core's walls by their axes: the hall, then the wider stair and elevator box. */
const CORE_WALLS: readonly (readonly [number, number])[] = [
  [6900, D],
  [6900, D + 1800],
  [5300, D + 1800],
  [5300, D + 5600],
  [11_700, D + 5600],
  [11_700, D + 1800],
  [10_100, D + 1800],
  [10_100, D],
];

/** The core on `levelId`: walls of `typeId`, the elevator facing the hall, the U stair. */
const core = (b: Builder, levelId: string, typeId: string): void => {
  CORE_WALLS.slice(1).forEach(([x, y], i) => {
    const [x0, y0] = CORE_WALLS[i] ?? [x, y];
    const wall = { start: point(x0, y0), end: point(x, y), typeId, height: 2800 };
    add(b, "wall", { ...wall, baseOffset: 0, alignment: "center" }, levelId);
  });
  const elevator = { ...DEFAULT_ELEVATOR, position: point(7900, D + 2775), height: FLOOR_HEIGHT };
  add(b, "elevator", elevator, levelId);
  add(
    b,
    "stair",
    {
      start: point(9700, D + 1800),
      rotation: Math.PI / 2,
      shape: "u",
      turn: "right",
      width: 1100,
      risers: 17,
      riserHeight: FLOOR_HEIGHT / 17,
      tread: 280,
    },
    levelId,
  );
};

/** Pilotis: a 30 × 30 cm pillar at every crossing of the axes. */
const pilotis = (b: Builder): void => {
  for (const [, x] of AXES_X)
    for (const [, y] of AXES_Y)
      add(
        b,
        "column",
        {
          position: point(x, y),
          rotation: 0,
          shape: "rectangle",
          width: 300,
          depth: 300,
          height: 2800,
          baseOffset: 0,
          material: "concrete",
        },
        GROUND,
      );
};

const SITE_EDGE = { x0: -12_000, x1: WIDTH + 12_000, y0: -14_000, y1: D + 14_000 };

/** The site: a lot falling towards the street, level under the building. */
const terrain = (b: Builder): void => {
  const { x0, x1, y0, y1 } = SITE_EDGE;
  const spot = (x: number, y: number, z: number) => ({ x, y, z });
  add(
    b,
    "terrain",
    {
      boundary: [point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1)],
      points: [
        spot(x0, y0, -900),
        spot(x1, y0, -1100),
        spot(x1, y1, 1400),
        spot(x0, y1, 1000),
        spot(-2500, -7000, -300),
        spot(WIDTH + 2500, -7000, -300),
        spot(-2500, D + 7500, 0),
        spot(WIDTH + 2500, D + 7500, 0),
        spot(-2500, -2000, 0),
        spot(WIDTH + 2500, -2000, 0),
        spot(-8000, 6000, 500),
        spot(WIDTH + 8000, 9000, 300),
      ],
      interval: 250,
      setback: 3000,
    },
    SITE,
  );
};

/** Everything but the apartments; `typeId` is the core walls' type. */
export const building = (b: Builder, typeId: string): void => {
  terrain(b);
  add(
    b,
    "ramp",
    { start: point(WIDTH / 2, -6150), end: point(WIDTH / 2, -150), width: 1500, rise: 500 },
    SITE,
  );
  add(b, "slab", { boundary: FOOTPRINT, thickness: GROUND_HEIGHT, offset: 0 }, GROUND);
  pilotis(b);
  core(b, GROUND, typeId);
  core(b, LEVEL, typeId);
  const roof = {
    boundary: FOOTPRINT,
    thickness: 150,
    offset: 0,
    parapet: 1100,
    parapetThickness: 150,
  };
  add(b, "slab", roof, ROOF);
};
