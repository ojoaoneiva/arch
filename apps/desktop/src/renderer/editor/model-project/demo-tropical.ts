/**
 * Cena de demonstração — jardim tropical (M9): the test bed for vegetation and daylight. A
 * small house with wide glazing stands behind a garden of coconut palms (the author's own
 * vegetation, the only one in the library): three framing the view, one of each variant, and
 * two groves planted by `scatterPlants` (variants, scale and rotation varied by a seed), with
 * rocks along the path. The same camera is saved at two hours, morning and midday, so lighting
 * can be compared with nothing else changed; a third view looks at the three variants.
 */
import { SNAPSHOT_VERSION, STANDARD_TYPES, type ModelSnapshot } from "@grafita/core";
import { add, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import {
  box,
  doorIn,
  placer,
  realisticView,
  slab,
  windowIn,
  type Placement,
  type Rect,
} from "./demo-common.ts";
import { scatterPlants, type ScatterRequest } from "../library/plant-scatter.ts";

const LEVEL = uuid(31, 2);
const HOUSE: Rect = [0, 0, 10_000, 7000];
const HEIGHT = 3000;
type Xy = readonly [number, number];

const at = (b: Builder, model: string, xy: Xy, more: Placement = {}): void => {
  placer(b, LEVEL)(model, xy, more);
};

const site = (b: Builder): void => {
  const [x0, y0, x1, y1] = [-20_000, -22_000, 30_000, 24_000];
  const spot = (x: number, y: number, z: number) => ({ x, y, z });
  add(
    b,
    "terrain",
    {
      boundary: [point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1)],
      points: [spot(x0, y0, -200), spot(x1, y0, -300), spot(x1, y1, 200), spot(x0, y1, 100)],
      interval: 250,
      setback: 4000,
    },
    LEVEL,
  );
};

const house = (b: Builder): void => {
  const walls = box(b, HOUSE, HEIGHT, LEVEL);
  doorIn(b, { hostId: walls.south, at: 5000, width: 1200 }, LEVEL);
  for (const x of [2000, 8000])
    windowIn(b, { hostId: walls.south, at: x, width: 3000, height: 2200, sill: 300 }, LEVEL);
  windowIn(b, { hostId: walls.east, at: 3500, width: 2400, height: 1500, sill: 900 }, LEVEL);
  slab(b, LEVEL, HOUSE, { top: 150, out: 400 });
  const roof = [point(-900, -900), point(10_900, -900), point(10_900, 7900), point(-900, 7900)];
  add(b, "slab", { boundary: roof, thickness: 300, offset: HEIGHT + 300, parapet: 0 }, LEVEL);
};

/** One coconut palm of each variant framing the view. */
const trees = (b: Builder): void => {
  at(b, "coconut-palm", [-2500, -9000], { variant: 0, seed: 3 });
  at(b, "coconut-palm", [13_500, -11_000], { variant: 1, seed: 8, rotation: 1.4 });
  at(b, "coconut-palm", [-6000, -2500], { variant: 2, seed: 11, rotation: 2.6 });
};

const BEDS: readonly ScatterRequest["area"][] = [
  [-11_000, -20_000, 3800, -1500],
  [6200, -20_000, 21_000, -1500],
];

/** A loose grove: palms about 6 m apart, every variant, sizes varied. */
const GROVE: Omit<ScatterRequest, "area" | "seed"> = {
  species: [{ model: "coconut-palm", weight: 1, variants: 3 }],
  spacing: 6000,
  density: 0.45,
  scale: [0.85, 1.15],
};

const beds = (b: Builder): void => {
  BEDS.forEach((area, i) => {
    for (const p of scatterPlants({ ...GROVE, area, seed: 101 + i * 31 })) {
      const { model, x, y, ...more } = p;
      at(b, model, [x, y], more);
    }
  });
  for (let y = -19_000; y < -1500; y += 2600) {
    at(b, "stones", [3500, y], { variant: Math.abs(y) % 5, seed: Math.abs(y) % 83 });
    at(b, "rocks-scatter", [6500, y + 1300], { variant: Math.abs(y) % 4, seed: 7 });
  }
  at(b, "boulder", [-4000, -16_000], { rotation: 0.8 });
  at(b, "boulder-tall", [17_000, -6000], { rotation: 2.2 });
};

const CAMERA = {
  eye: { x: 5000, y: -21_000, z: 1650 },
  target: { x: 5000, y: -2000, z: 3200 },
} as const;

/** Close on the coconut palms (young, tall and the clump of three), mid-morning. */
const PALMS = {
  eye: { x: 1500, y: -24_500, z: 1700 },
  target: { x: -3500, y: -6000, z: 6000 },
  hour: 10,
} as const;

/** The tropical garden scene; `name` is the project's name in the interface language. */
export const demoTropical = (name: string): ModelSnapshot => {
  const b = newBuilder();
  site(b);
  house(b);
  trees(b);
  beds(b);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: uuid(31, 1), name, latitude: -23.55, north: 0 },
    levels: [{ id: LEVEL, name: "Implantação", elevation: 0 }],
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES],
    elements: b.elements,
    views: [
      realisticView(uuid(34, 1), LEVEL, "Jardim · manhã", { ...CAMERA, hour: 8 }),
      realisticView(uuid(34, 2), LEVEL, "Jardim · meio-dia", { ...CAMERA, hour: 12 }),
      realisticView(uuid(34, 3), LEVEL, "Coqueiros", PALMS),
    ],
    sheets: [],
  };
};
