/**
 * The house at dusk, what is built (M11.16): the glass pavilion, the two-storey wing at its west
 * with the glazed hall, the bedroom wing beyond the garden, flat roofs with a dark edge and wide
 * eaves, floors and decks.
 */
import { DEFAULT_WINDOW, WALL_TYPE_MASONRY_15 } from "@grafita/core";
import { add, point, type Builder } from "./model-builder.ts";
import { box, type Rect } from "./demo-common.ts";
import { GROUND, UPPER } from "./demo-dusk-levels.ts";

export const PAVILION: Rect = [0, 0, 9000, 11_000];
export const HEIGHT = 3400;
const HALL: Rect = [-9500, 2500, 0, 9500];
const LINK: Rect = [-4000, 9500, -1200, 17_000];
const BEDROOM: Rect = [-4000, 17_000, 3500, 22_500];
const UPSTAIRS: Rect = [-11_500, -1500, -3200, 9500];

const DARK = "metal-black-matte";
const SOFFIT = "wood-veneer-light";
const PLASTER = "plaster-stucco";

const ring = ([x0, y0, x1, y1]: Rect, out = 0) => [
  point(x0 - out, y0 - out),
  point(x1 + out, y0 - out),
  point(x1 + out, y1 + out),
  point(x0 - out, y1 + out),
];

interface Plate {
  readonly top: number;
  readonly thickness: number;
  readonly finish: string;
  readonly out?: number;
  readonly level?: string;
}

const plate = (b: Builder, rect: Rect, { out = 0, level = GROUND, ...p }: Plate): void => {
  add(
    b,
    "slab",
    { boundary: ring(rect, out), thickness: p.thickness, offset: p.top, finish: p.finish },
    level,
  );
};

/** A roof with a thin dark edge over a light soffit, `over` the walls by the eave. */
const roof = (b: Builder, rect: Rect, over: number, [top, level]: readonly [number, string]) => {
  plate(b, rect, { top: top + 40, thickness: 40, finish: SOFFIT, out: over - 60, level });
  plate(b, rect, { top: top + 330, thickness: 290, finish: DARK, out: over, level });
  plate(b, rect, { top: top + 560, thickness: 230, finish: DARK, out: -700, level });
};

interface Glazing {
  readonly hostId: string;
  /** From the wall's start, both ends. */
  readonly from: number;
  readonly to: number;
  readonly height: number;
  /** Widths of the panes; what is left is the last one's. */
  readonly panes: readonly number[];
  readonly transom?: number;
  readonly level?: string;
}

/** Glass from the floor up, in dark frames. */
const glaze = (b: Builder, g: Glazing): void => {
  const panels = [
    ...g.panes.map((width) => ({ operation: "fixed", width })),
    { operation: "fixed" },
  ];
  add(
    b,
    "window",
    {
      ...DEFAULT_WINDOW,
      hostId: g.hostId,
      position: (g.from + g.to) / 2,
      width: g.to - g.from,
      height: g.height,
      sill: 0,
      operation: "fixed",
      leaves: panels.length,
      panels,
      finish: DARK,
      ...(g.transom === undefined ? {} : { transom: { height: g.transom, operation: "fixed" } }),
    },
    g.level ?? GROUND,
  );
};

const wall = (b: Builder, from: readonly [number, number], to: readonly [number, number]) =>
  add(
    b,
    "wall",
    {
      start: point(from[0], from[1]),
      end: point(to[0], to[1]),
      typeId: WALL_TYPE_MASONRY_15,
      height: HEIGHT,
      baseOffset: 0,
      alignment: "center",
      leftMaterial: PLASTER,
      rightMaterial: PLASTER,
    },
    GROUND,
  );

const column = (b: Builder, x: number, y: number): void => {
  add(
    b,
    "column",
    {
      shape: "rect",
      position: point(x, y),
      width: 220,
      depth: 220,
      rotation: 0,
      height: HEIGHT,
      baseOffset: 0,
      material: "steel",
      finish: DARK,
    },
    GROUND,
  );
};

const pavilion = (b: Builder): void => {
  const walls = box(b, PAVILION, HEIGHT, GROUND);
  const height = HEIGHT - 60;
  glaze(b, { hostId: walls.south, from: 90, to: 8910, height, panes: [1500, 1450, 2900, 1450] });
  glaze(b, { hostId: walls.east, from: 90, to: 10_910, height, panes: [2700, 2700, 2700] });
  // The north wall runs from east to west; its last 1.90 m stay closed, behind the curtain.
  glaze(b, { hostId: walls.north, from: 90, to: 7100, height, panes: [2340, 2340] });
  for (const [x, y] of [
    [8990, 10],
    [8990, 10_990],
    [10, 10],
  ] as const)
    column(b, x, y);
  roof(b, PAVILION, 1700, [HEIGHT, GROUND]);
};

/** The glazed hall under the upper storey, and the gallery to the bedrooms. */
const wings = (b: Builder): void => {
  const [x0, y0, , y1] = HALL;
  const south = wall(b, [x0, y0], [-150, y0]);
  wall(b, [x0, y1], [x0, y0]);
  wall(b, [-150, y1], [x0, y1]);
  glaze(b, {
    hostId: south,
    from: 4300,
    to: 9250,
    height: 3300,
    panes: [1650, 1650],
    transom: 700,
  });
  plate(b, HALL, { top: 0, thickness: 120, finish: "floor-light-planks", out: 0 });
  const link = box(b, LINK, 3000, GROUND);
  glaze(b, { hostId: link.east, from: 400, to: 7100, height: 2900, panes: [2200, 2200] });
  plate(b, LINK, { top: 0, thickness: 120, finish: "floor-light-planks" });
  roof(b, LINK, 900, [3000, GROUND]);
  const bedroom = box(b, BEDROOM, 3000, GROUND);
  glaze(b, { hostId: bedroom.south, from: 2900, to: 7410, height: 2900, panes: [1500, 1500] });
  glaze(b, { hostId: bedroom.east, from: 90, to: 3000, height: 2900, panes: [1450] });
  plate(b, BEDROOM, { top: 0, thickness: 120, finish: "floor-light-planks" });
  roof(b, BEDROOM, 1200, [3000, GROUND]);
};

const upstairs = (b: Builder): void => {
  const walls = box(b, UPSTAIRS, 2900, UPPER);
  plate(b, UPSTAIRS, { top: 0, thickness: 300, finish: PLASTER, out: 75, level: UPPER });
  glaze(b, {
    hostId: walls.south,
    from: 1200,
    to: 8200,
    height: 2800,
    panes: [1750, 1750, 1750],
    level: UPPER,
  });
  glaze(b, { hostId: walls.east, from: 300, to: 5200, height: 2800, panes: [2400], level: UPPER });
  roof(b, UPSTAIRS, 1400, [2900, UPPER]);
};

const ROOMS = [
  { at: [4500, 5500], name: "Estar e jantar", number: "1", level: GROUND, height: HEIGHT },
  { at: [-2600, 13_000], name: "Galeria", number: "2", level: GROUND, height: 3000 },
  { at: [0, 20_000], name: "Quarto", number: "3", level: GROUND, height: 3000 },
  { at: [-7000, 4000], name: "Quarto superior", number: "4", level: UPPER, height: 2900 },
] as const;

const rooms = (b: Builder): void => {
  for (const { at, name, number, level, height } of ROOMS)
    add(
      b,
      "room",
      {
        seed: point(at[0], at[1]),
        name,
        number,
        ceilingHeight: height,
        floorMaterial: "floor-light-planks",
        wallMaterial: "paint-beige",
        ceilingMaterial: "paint-off-white",
      },
      level,
    );
};

/** The pavilion's floor runs out under the eaves; the stone goes around the pool. */
const decks = (b: Builder): void => {
  const stone = "porcelain-stone-grey";
  plate(b, [-1700, -2200, 11_000, 2500], { top: 0, thickness: 120, finish: stone });
  plate(b, [0, 2500, 11_000, 12_600], { top: 0, thickness: 120, finish: stone });
  plate(b, [11_000, -2200, 21_000, 23_500], { top: 0, thickness: 120, finish: stone });
};

export const duskHouse = (b: Builder): void => {
  pavilion(b);
  wings(b);
  upstairs(b);
  rooms(b);
  decks(b);
};
