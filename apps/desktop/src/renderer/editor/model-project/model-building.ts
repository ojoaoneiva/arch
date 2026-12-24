/**
 * The model project as a building (M5C.10, design boards "Visão geral do edifício" and
 * "Pavimentos explodidos"): the site with the modelled terrain, its garden and the entrance ramp, a ground
 * floor on pilotis, the pavimento tipo with the apartments and six more floors that repeat it
 * (ADR-055), and the roof slab with its parapet. The circulation core is inside the footprint.
 *
 * Heights: 2.95 m from floor to floor (2.80 m walls on a 15 cm slab); the ground floor stands
 * 50 cm above the site, reached by a 6 m ramp at 8.33 %.
 */
import type { ModelSnapshot } from "@grafita/core";
import { add, LEVEL, point, uuid, type Builder } from "./model-builder.ts";
import {
  coreContents,
  coreEnds,
  coreWalls,
  ELEVATOR,
  FLOOR_HEIGHT,
  STAIR,
  type WallTypes,
} from "./model-core.ts";
import { AXES_X, AXES_Y, DEPTH, WIDTH } from "./model-plan.ts";

type Level = ModelSnapshot["levels"][number];

export { FLOOR_HEIGHT };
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
/** The reference floor's rectangular outline, measured to the outer wall faces. */
export const FOOTPRINT = [
  point(-150, -150),
  point(WIDTH + 150, -150),
  point(WIDTH + 150, D + 150),
  point(-150, D + 150),
];

/** A notch leaves the stairwell open in every repeated floor slab. */
export const TYPICAL_SLAB = [
  point(-150, -150),
  point(7512, -150),
  point(7512, 3003),
  point(9492, 3003),
  point(9492, -150),
  point(WIDTH + 150, -150),
  point(WIDTH + 150, D + 150),
  point(-150, D + 150),
];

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

/**
 * Trees and bushes on the site (M5C.17): inside the flat part of the lot (the spots at 0 around
 * the building), the larger trees in the back garden, aspens along the east side, bushes by the
 * entrance on both sides of the ramp.
 */
const GARDEN = [
  ["oak", 2500, 15_000, 7000, 6000],
  ["ash", 8500, 15_800, 8000, 5000],
  ["oak", 14_500, 15_000, 6500, 5500],
  ["pine", -1200, 17_200, 9000, 3500],
  ["aspen", 19_000, 2500, 9000, 3000],
  ["aspen", 19_000, 7500, 8500, 3000],
  ["bush", 2000, -1200, 1200, 1600],
  ["bush", 4500, -1200, 1000, 1400],
  ["bush", 12_500, -1200, 1100, 1500],
  ["bush", 15_000, -1200, 1300, 1700],
  ["bush", -1500, 4000, 1400, 1800],
] as const;

const garden = (b: Builder): void => {
  GARDEN.forEach(([species, x, y, height, canopy], i) => {
    const tree = { position: point(x, y), rotation: 0, species, height, canopy, seed: i + 1 };
    add(b, "vegetation", { ...tree, baseOffset: 0 }, SITE);
  });
};

/** The ground floor's enclosure: the core's sides and back between the pilotis. */
const GROUND_WALLS = [
  [6306, 0, 6306, DEPTH],
  [10_694, 0, 10_694, DEPTH],
  [6306, DEPTH, 10_694, DEPTH],
] as const;

/** Everything but the apartments; `types` are the wall types by kind. */
export const building = (b: Builder, types: WallTypes): void => {
  terrain(b);
  garden(b);
  add(
    b,
    "ramp",
    { start: point(WIDTH / 2, -6150), end: point(WIDTH / 2, -150), width: 1500, rise: 500 },
    SITE,
  );
  add(b, "slab", { boundary: FOOTPRINT, thickness: GROUND_HEIGHT, offset: 0 }, GROUND);
  pilotis(b);
  coreWalls(b, GROUND, types);
  for (const [x0, y0, x1, y1] of GROUND_WALLS) {
    const wall = { start: point(x0, y0), end: point(x1, y1), typeId: types.party, height: 2800 };
    add(b, "wall", { ...wall, baseOffset: 0, alignment: "center" }, GROUND);
  }
  add(b, "elevator", ELEVATOR, GROUND);
  add(b, "stair", STAIR, GROUND);
  coreWalls(b, LEVEL, types);
  coreContents(b, LEVEL);
  const roof = {
    boundary: FOOTPRINT,
    thickness: 150,
    offset: 0,
    parapet: 1100,
    parapetThickness: 150,
  };
  add(b, "slab", roof, ROOF);
  coreEnds(b, { roof: ROOF, site: SITE }, types);
};
