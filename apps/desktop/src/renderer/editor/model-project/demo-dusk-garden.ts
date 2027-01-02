/**
 * The house at dusk, what is outside (M11.16): the lot, the wall around the garden, the two
 * pools and their lights, and the planting, lit from below by spikes as in the references.
 */
import { WALL_TYPE_MASONRY_15 } from "@grafita/core";
import { add, point, type Builder } from "./model-builder.ts";
import { placer, type Placement } from "./demo-common.ts";
import { GROUND, lamp } from "./demo-dusk-levels.ts";

type Xy = readonly [number, number];

const LOT = [
  point(-22_000, -24_000),
  point(30_000, -24_000),
  point(30_000, 38_000),
  point(-22_000, 38_000),
];

const site = (b: Builder): void => {
  add(
    b,
    "terrain",
    {
      boundary: LOT,
      points: LOT.map((p) => ({ ...p, z: -60 })),
      interval: 500,
      setback: 0,
      cover: "lawn-bermuda",
    },
    GROUND,
  );
  const ends = [
    [point(25_500, -12_000), point(25_500, 31_000)],
    [point(25_500, 31_000), point(-14_000, 31_000)],
  ];
  for (const [start, end] of ends)
    add(
      b,
      "wall",
      {
        start,
        end,
        typeId: WALL_TYPE_MASONRY_15,
        height: 2400,
        baseOffset: -60,
        alignment: "center",
        leftMaterial: "concrete-troweled",
        rightMaterial: "concrete-troweled",
      },
      GROUND,
    );
};

const rect = (x0: number, y0: number, x1: number, y1: number) => [
  point(x0, y0),
  point(x1, y0),
  point(x1, y1),
  point(x0, y1),
];

const pools = (b: Builder): void => {
  add(
    b,
    "pool",
    {
      boundary: rect(-3200, -9800, 12_200, -2500),
      depth: 450,
      offset: 0,
      waterLevel: 40,
      coping: 300,
      copingMaterial: "porcelain-cement-look",
      water: { preset: "mirror" },
    },
    GROUND,
  );
  add(
    b,
    "pool",
    {
      boundary: rect(13_200, 1500, 18_400, 20_500),
      depth: 1400,
      offset: 0,
      waterLevel: 90,
      coping: 300,
      copingMaterial: "porcelain-cement-look",
      lining: "mosaic-pool-blue",
      water: { preset: "turquoise" },
    },
    GROUND,
  );
  for (const y of [3500, 7000, 10_500, 14_000, 17_500])
    lamp(b, "pool-light", {
      at: [18_340, y],
      height: -600,
      rotation: Math.PI,
      light: { shadow: false, lumens: 2200 },
    });
};

/** A plant with a spike at its foot, on the side it is seen from. */
const uplit = (b: Builder, model: string, [x, y]: Xy, more: Placement = {}): void => {
  placer(b, GROUND)(model, [x, y], { elevation: -60, ...more });
  lamp(b, "garden-spike", {
    at: [x - 1100, y - 1100],
    height: -40,
    rotation: Math.PI / 4,
    light: { lumens: 700, beam: 55, tilt: 145, kelvin: 2800, shadow: false },
  });
};

const LIT: readonly (readonly [string, Xy, Placement])[] = [
  ["banana", [13_300, -4200], { variant: 2, seed: 3 }],
  ["banana", [-4300, 300], { variant: 1, seed: 5 }],
  ["cordyline", [14_800, -6500], { variant: 2, seed: 8 }],
  ["banana", [7600, 14_600], { variant: 1, seed: 2 }],
  ["banana", [4300, 15_800], { variant: 2, seed: 7 }],
  ["areca", [1400, 14_200], { variant: 0, seed: 4 }],
  ["banana", [22_600, 8500], { variant: 2, seed: 9 }],
  ["banana", [22_800, 13_500], { variant: 1, seed: 6 }],
  ["olive", [22_600, 18_500], { variant: 1, seed: 2 }],
  ["areca", [22_700, 3500], { variant: 0, seed: 1 }],
  ["pandanus", [12_000, 25_500], { variant: 1, seed: 3 }],
  ["banana", [17_500, 25_600], { variant: 1, seed: 8 }],
];

const DARK_ONES: readonly (readonly [string, Xy, Placement])[] = [
  ["coconut-palm", [15_800, -1200], { variant: 1, seed: 2 }],
  ["coconut-palm", [20_500, -5500], { variant: 0, seed: 5 }],
  ["coconut-palm", [-1500, 24_800], { variant: 1, seed: 9 }],
  ["coconut-palm", [8500, 27_500], { variant: 2, seed: 3 }],
  ["coconut-palm", [23_800, 16_000], { variant: 1, seed: 7 }],
  ["coconut-palm", [14_500, 28_600], { variant: 0, seed: 6 }],
  ["beccariophoenix", [20_500, 27_500], { variant: 1, seed: 3 }],
  ["ficus", [11_500, 34_500], { variant: 2, seed: 1 }],
  ["tipuana", [4000, 34_500], { variant: 1, seed: 4 }],
  ["oak", [28_300, 24_500], { variant: 0, seed: 2 }],
  ["ficus", [28_200, 12_500], { variant: 1, seed: 6 }],
  ["tipuana", [28_500, 4000], { variant: 0, seed: 3 }],
  ["ficus", [19_500, 34_500], { variant: 1, seed: 8 }],
];

/** Low plants that close the beds: between the trees and along the wall. */
const beds = (b: Builder): void => {
  const at = placer(b, GROUND);
  const low = ["licuala", "cordyline", "guzmania", "licuala", "boxwood"];
  const bed = ([x0, y0]: Xy, [x1, y1]: Xy, count: number): void => {
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      const aside = ((i * 7919) % 13) / 13 - 0.5;
      at(
        low[i % low.length] ?? "licuala",
        [x0 + (x1 - x0) * t + aside * 900, y0 + (y1 - y0) * t + aside * 700],
        { variant: i % 3, seed: i + 1, elevation: -60, rotation: i * 1.7 },
      );
    }
  };
  bed([22_000, 1000], [22_400, 24_000], 22);
  bed([24_200, -2000], [24_300, 30_000], 22);
  bed([1000, 15_200], [10_200, 16_400], 9);
  bed([6000, 27_000], [24_000, 29_500], 12);
  bed([13_500, -3200], [14_500, -9500], 7);
  bed([-4600, -900], [-4200, -7500], 6);
};

/** Two loungers with their cushions, and two stools by the reflecting pool. */
const loungers = (b: Builder): void => {
  for (const [x, y] of [
    [19_900, 11_000],
    [19_900, 6200],
    [12_100, 8800],
  ] as const) {
    const piece = { boundary: rect(x - 350, y - 1000, x + 350, y + 1000), thickness: 90 };
    add(b, "slab", { ...piece, offset: 300, finish: "wood-walnut" }, GROUND);
    add(b, "slab", { ...piece, offset: 400, finish: "fabric-plain-white" }, GROUND);
  }
};

export const duskGarden = (b: Builder): void => {
  site(b);
  pools(b);
  for (const [model, xy, more] of LIT) uplit(b, model, xy, more);
  for (const [model, xy, more] of DARK_ONES)
    placer(b, GROUND)(model, xy, { elevation: -60, ...more });
  beds(b);
  loungers(b);
};
