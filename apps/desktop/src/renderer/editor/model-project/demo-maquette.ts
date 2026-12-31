/**
 * Cena de demonstração — maquete (M10.17, docs/14 section 13): the test bed for the maquette
 * styles, shaped like the author's reference. An eight-storey building behind a grid of fins
 * and fluted bands, glazed walls set back from it, a stair seen through the front, a box on the
 * roof, on a lot with 5 m of relief. The saved view opens in Maquete de papel, seen from above
 * through a long lens.
 */
import {
  DEFAULT_RAILING,
  SNAPSHOT_VERSION,
  STANDARD_TYPES,
  WALL_TYPE_MASONRY_15,
  type ModelSnapshot,
} from "@grafita/core";
import { add, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import { box, realisticView, slab, windowIn, type Rect } from "./demo-common.ts";

const FLOORS = 8;
const FLOOR = 3000;
const BASE = 450;
const W = 16_000;
const D = 12_000;
/** The glazed walls stand this far behind the grid. */
const SET_BACK = 900;
const BAY = 2000;
const FIN = { width: 220, depth: 700 } as const;
const BAND = { depth: 160, height: 800 } as const;
/** The bay of the stair, open from floor to floor behind the front's glass. */
const STAIR_BAY = { x0: 7000, x1: 9000, y1: 5200 } as const;

const SITE = uuid(41, 2);
const TYPICAL = uuid(41, 3);
const ROOF = uuid(41, 4);

type Level = ModelSnapshot["levels"][number];

const levels = (): Level[] => [
  { id: SITE, name: "Implantação", elevation: 0 },
  { id: TYPICAL, name: "Térreo (tipo)", elevation: BASE },
  ...Array.from({ length: FLOORS - 1 }, (_, i) => ({
    id: uuid(41, 10 + i),
    name: `${String(i + 1)}º pavimento`,
    elevation: BASE + (i + 1) * FLOOR,
    repeats: TYPICAL,
  })),
  { id: ROOF, name: "Cobertura", elevation: BASE + FLOORS * FLOOR },
];

/** A lot climbing to the back and to the right, with a hollow in front. */
const terrain = (b: Builder): void => {
  const [x0, y0, x1, y1] = [-15_000, -16_000, W + 19_000, D + 15_000];
  const spots = [
    [x0, y0, -2600],
    [x1, y0, -700],
    [x1, y1, 3400],
    [x0, y1, 1500],
    [-3000, -9000, -1700],
    [8000, -13_000, -2400],
    [W + 8000, -8000, -300],
    [W + 5000, 2000, 700],
    [W + 13_000, 9000, 2400],
    [9000, D + 6000, 1400],
    [-6000, D + 2000, 500],
    [-10_000, 3000, -500],
    [-2500, -2500, -300],
    [W + 2500, D + 2500, 900],
  ] as const;
  add(
    b,
    "terrain",
    {
      boundary: [point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1)],
      points: spots.map(([x, y, z]) => ({ x, y, z })),
      interval: 500,
      setback: 0,
    },
    SITE,
  );
};

const piece = (
  b: Builder,
  [x, y]: readonly [number, number],
  size: { readonly width: number; readonly depth: number; readonly height: number },
  baseOffset = 0,
): void => {
  const shape = { rotation: 0, shape: "rectangle", material: "concrete" };
  add(b, "column", { position: point(x, y), ...shape, ...size, baseOffset }, TYPICAL);
};

/** Fins at every bay, and a fluted band under each slab, around the four sides. */
const grid = (b: Builder): void => {
  const height = FLOOR;
  for (let x = 0; x <= W; x += BAY) for (const y of [0, D]) piece(b, [x, y], { ...FIN, height });
  for (let y = BAY; y < D; y += BAY)
    for (const x of [0, W]) piece(b, [x, y], { width: FIN.depth, depth: FIN.width, height });
  const under = FLOOR - 150 - BAND.height;
  for (const y of [0, D]) piece(b, [W / 2, y], { ...BAND, width: W }, under);
  const side = { width: BAND.depth, depth: D, height: BAND.height };
  for (const x of [0, W]) piece(b, [x, D / 2], side, under);
};

const inside: Rect = [SET_BACK, SET_BACK, W - SET_BACK, D - SET_BACK];

/** The walls behind the grid, a tall window in every bay. */
const enclosure = (b: Builder): void => {
  const walls = box(b, inside, FLOOR - 150, TYPICAL);
  const sides = [
    [walls.south, W],
    [walls.north, W],
    [walls.east, D],
    [walls.west, D],
  ] as const;
  for (const [hostId, length] of sides)
    for (let at = BAY / 2; at < length; at += BAY) {
      const centre = at - SET_BACK;
      if (centre < 800 || centre > length - 2 * SET_BACK - 800) continue;
      windowIn(b, { hostId, at: centre, width: 1500, height: 2300, sill: 150 }, TYPICAL);
    }
  const wall = (ax: number, ay: number, bx: number, by: number): void => {
    const path = { start: point(ax, ay), end: point(bx, by), typeId: WALL_TYPE_MASONRY_15 };
    add(b, "wall", { ...path, height: FLOOR - 150, baseOffset: 0, alignment: "center" }, TYPICAL);
  };
  const { x0, x1, y1 } = STAIR_BAY;
  wall(x0 - 150, SET_BACK, x0 - 150, D - SET_BACK);
  wall(x1 + 150, SET_BACK, x1 + 150, D - SET_BACK);
  wall(x0 - 150, y1 + 600, x1 + 150, y1 + 600);
};

const typical = (b: Builder): void => {
  const { x0, x1, y1 } = STAIR_BAY;
  const front = SET_BACK + 100;
  const outline = [
    point(-100, -100),
    point(W + 100, -100),
    point(W + 100, D + 100),
    point(x1, D + 100),
    point(x1, front),
    point(x0, front),
    point(x0, y1),
    point(x1 - 1, y1),
    point(x1 - 1, D + 100),
    point(-100, D + 100),
  ];
  add(b, "slab", { boundary: outline, thickness: 150, offset: 0 }, TYPICAL);
  add(
    b,
    "stair",
    {
      start: point(x1 - 500, y1 - 100),
      rotation: -Math.PI / 2,
      shape: "u",
      turn: "right",
      width: 900,
      risers: 18,
      riserHeight: FLOOR / 18,
      tread: 280,
      firstFlight: 9,
    },
    TYPICAL,
  );
};

const roof = (b: Builder): void => {
  const outline = [
    point(-350, -350),
    point(W + 350, -350),
    point(W + 350, D + 350),
    point(-350, D + 350),
  ];
  const cap = { thickness: 250, offset: 0, parapet: 700, parapetThickness: 200 };
  add(b, "slab", { boundary: outline, ...cap }, ROOF);
  // A balsa box: four carcasses side by side.
  for (let k = 0; k < 5; k += 1)
    add(
      b,
      "furniture",
      {
        family: "wardrobe",
        params: { width: 4000, depth: 700, height: 2400 },
        position: point(5200, 4300 + k * 700),
        rotation: 0,
        mirrored: false,
        elevation: 0,
      },
      ROOF,
    );
  add(b, "railing", { ...DEFAULT_RAILING, start: point(600, 600), end: point(W - 600, 600) }, ROOF);
};

const CAMERA = {
  style: "model-paper",
  lens: 16,
  sun: false,
  eye: { x: -98_000, y: -138_000, z: 122_000 },
  target: { x: 10_000, y: 1500, z: 7000 },
} as const;

/** The maquette scene; `name` is the project's name in the interface language. */
export const demoMaquette = (name: string): ModelSnapshot => {
  const b = newBuilder();
  terrain(b);
  slab(b, SITE, [0, 0, W, D], { top: BASE - 150, out: 400 });
  grid(b);
  typical(b);
  enclosure(b);
  roof(b);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: uuid(41, 1), name, latitude: -23.55, north: 0 },
    levels: levels(),
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES],
    elements: b.elements,
    views: [realisticView(uuid(44, 1), SITE, "Maquete de papel", CAMERA)],
    sheets: [],
  };
};
