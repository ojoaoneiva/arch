/**
 * The house at dusk, what is inside (M11.16): the living and dining room in the app's own
 * furniture, the niche with its lit shelves, curtains, and the lamps of every room.
 */
import { add, type Builder } from "./model-builder.ts";
import { placement, type PlanFurniture } from "./model-furniture.ts";
import { GROUND, lamp, UPPER } from "./demo-dusk-levels.ts";
import { HEIGHT } from "./demo-dusk-house.ts";

type Piece = PlanFurniture & { readonly finish: string; readonly elevation?: number };

const LINEN = "fabric-plain-white";
const OAK = "wood-oak";
const WALNUT = "wood-walnut";

const LIVING: readonly Piece[] = [
  {
    family: "sofa",
    at: [1900, 9300],
    back: "N",
    params: { seats: 3, seatWidth: 720, depth: 950 },
    finish: LINEN,
  },
  { family: "armchair", at: [4100, 9100], back: "N", angle: -0.5, finish: WALNUT },
  { family: "armchair", at: [3350, 6700], back: "S", angle: 0.35, finish: WALNUT },
  { family: "armchair", at: [1200, 6500], back: "S", angle: -0.2, finish: WALNUT },
  {
    family: "round-table",
    at: [2600, 8000],
    back: "S",
    params: { diameter: 900, chairs: 0 },
    finish: OAK,
  },
  {
    family: "dining-table",
    at: [6700, 5200],
    back: "E",
    params: { width: 2600, depth: 1100, chairsPerSide: 3 },
    finish: OAK,
  },
  {
    family: "cabinet",
    at: [320, 7000],
    back: "W",
    params: { width: 2400, depth: 450, height: 850 },
    finish: WALNUT,
  },
];

/** Shelves in the niche, one over the other. */
const shelves = (): readonly Piece[] =>
  [1350, 1800].map((elevation) => ({
    family: "cabinet",
    at: [240, 7000],
    back: "W",
    params: { width: 1800, depth: 300, height: 60 },
    finish: OAK,
    elevation,
  }));

/** Linen from the ceiling to the floor: two lengths, as a piece is at most 2.40 m tall. */
const curtain = ([x, y]: readonly [number, number], width: number, height: number): Piece[] =>
  [0, 2400].map((elevation) => ({
    family: "cabinet",
    at: [x, y],
    back: "N",
    params: { width, depth: 120, height: elevation === 0 ? 2400 : Math.max(300, height - 2400) },
    finish: "fabric-linen-grey",
    elevation,
  }));

const pieces = (b: Builder, list: readonly Piece[], level: string): void => {
  for (const { finish, elevation, ...piece } of list)
    add(
      b,
      "furniture",
      { ...placement(piece, false), finish, ...(elevation === undefined ? {} : { elevation }) },
      level,
    );
};

/** Recessed spots in pairs, as in the references; one of each pair draws the shadows. */
const ceilingSpots = (b: Builder): void => {
  for (const x of [1500, 4500, 7500])
    for (const y of [1500, 4200, 7000, 9700])
      for (const [dx, shadow] of [
        [-70, true],
        [70, false],
      ] as const)
        lamp(b, "spot-round", {
          at: [x + dx, y + dx],
          height: HEIGHT - 10,
          light: { beam: 95, lumens: 360, softness: 1, shadow },
        });
};

/** Under the eaves, washing the glass and the deck. */
const eaveSpots = (b: Builder): void => {
  const light = { beam: 95, lumens: 320, softness: 1, shadow: false };
  for (const x of [600, 3200, 5800, 8400])
    lamp(b, "spot-round", { at: [x, -900], height: HEIGHT - 10, light });
  for (const y of [1200, 4000, 6800, 9600])
    lamp(b, "spot-round", { at: [9900, y], height: HEIGHT - 10, light });
  for (const x of [1500, 4500, 7500])
    lamp(b, "spot-round", { at: [x, 11_900], height: HEIGHT - 10, light });
};

const otherLamps = (b: Builder): void => {
  lamp(b, "profile", {
    at: [6700, 5200],
    height: 2050,
    rotation: Math.PI / 2,
    length: 1800,
    light: { lumens: 900, kelvin: 2700 },
  });
  lamp(b, "pendant", { at: [2300, 9900], height: 1950, light: { lumens: 500 } });
  lamp(b, "table-lamp", { at: [350, 5950], height: 850, light: { lumens: 300 } });
  for (const height of [1330, 1780, 2500])
    lamp(b, "led-strip", {
      at: [330, 7000],
      height,
      rotation: Math.PI / 2,
      length: 1700,
      light: { lumens: 250, range: 2500 },
    });
};

const WING_SPOTS = [
  { at: [-7500, 4200], height: 3200, level: GROUND },
  { at: [-4000, 4200], height: 3200, level: GROUND },
  { at: [-1500, 4200], height: 3200, level: GROUND },
  { at: [-2600, 11_500], height: 2980, level: GROUND },
  { at: [-2600, 14_500], height: 2980, level: GROUND },
  { at: [-1500, 19_000], height: 2980, level: GROUND },
  { at: [1700, 19_000], height: 2980, level: GROUND },
  { at: [-9500, 1000], height: 2880, level: UPPER },
  { at: [-7000, 1000], height: 2880, level: UPPER },
  { at: [-4700, 1000], height: 2880, level: UPPER },
] as const;

const wings = (b: Builder): void => {
  for (const { at, height, level } of WING_SPOTS)
    lamp(b, "panel-light", {
      at,
      height,
      level,
      light: { kelvin: 2700, lumens: 900, shadow: false },
    });
  pieces(
    b,
    [
      ...curtain([-3000, 2800], 1400, 3300),
      ...curtain([-800, 17_300], 900, 2900),
      { family: "desk", at: [1500, 21_900], back: "N", params: { width: 1600 }, finish: WALNUT },
    ],
    GROUND,
  );
  pieces(b, [...curtain([-9800, -1200], 900, 2800), ...curtain([-3900, -1200], 900, 2800)], UPPER);
};

export const duskInterior = (b: Builder): void => {
  pieces(b, [...LIVING, ...shelves(), ...curtain([1000, 10_780], 1700, HEIGHT - 20)], GROUND);
  ceilingSpots(b);
  eaveSpots(b);
  otherLamps(b);
  wings(b);
};
