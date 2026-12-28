/**
 * Cena de demonstração — exterior (M8, M9): a single-storey house on a lot, every plant from
 * the author's vegetation library. Coconut palms flank the gate, stand on the front lawn and in
 * the back garden; clipped boxwood lines the path; tipuanas shade the street; cordyline, lamb's
 * ear and guzmania make a front bed; an olive, a banana plant and a beccariophoenix at the back.
 * Two saved 3D views in the realistic style.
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

const LEVEL = uuid(21, 2);
const HOUSE: Rect = [0, 0, 12_000, 8000];
const HEIGHT = 2900;
const FLOOR = 150;
type Xy = readonly [number, number];

const at = (b: Builder, model: string, xy: Xy, more: Placement = {}): void => {
  placer(b, LEVEL)(model, xy, more);
};

const site = (b: Builder): void => {
  const spot = (x: number, y: number, z: number) => ({ x, y, z });
  const [x0, y0, x1, y1] = [-18_000, -16_000, 28_000, 24_000];
  add(
    b,
    "terrain",
    {
      boundary: [point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1)],
      points: [spot(x0, y0, -400), spot(x1, y0, -500), spot(x1, y1, 300), spot(x0, y1, 200)],
      interval: 250,
      setback: 4000,
    },
    LEVEL,
  );
};

const house = (b: Builder): void => {
  const walls = box(b, HOUSE, HEIGHT, LEVEL);
  doorIn(b, { hostId: walls.south, at: 6000, width: 1000 }, LEVEL);
  for (const x of [2500, 9500])
    windowIn(b, { hostId: walls.south, at: x, width: 2400, height: 1500, sill: 900 }, LEVEL);
  windowIn(b, { hostId: walls.north, at: 6000, width: 3600, height: 2100, sill: 200 }, LEVEL);
  windowIn(b, { hostId: walls.east, at: 4000, width: 1800, height: 1200, sill: 1000 }, LEVEL);
  windowIn(b, { hostId: walls.west, at: 4000, width: 1800, height: 1200, sill: 1000 }, LEVEL);
  slab(b, LEVEL, HOUSE, { top: FLOOR, out: 400 });
  add(
    b,
    "slab",
    {
      boundary: [point(-600, -600), point(12_600, -600), point(12_600, 8600), point(-600, 8600)],
      thickness: 250,
      offset: HEIGHT + 250,
      parapet: 500,
      parapetThickness: 150,
    },
    LEVEL,
  );
  add(
    b,
    "room",
    { seed: point(6000, 4000), name: "Casa", number: "1", floorMaterial: "porcelain-cream" },
    LEVEL,
  );
};

const front = (b: Builder): void => {
  at(b, "coconut-palm", [3600, -10_600], { variant: 1, seed: 2 });
  at(b, "coconut-palm", [8400, -10_600], { variant: 1, seed: 9, rotation: 2 });
  at(b, "coconut-palm", [-6000, -6500], { variant: 0, seed: 4 });
  at(b, "coconut-palm", [-10_500, -2500], { variant: 1, seed: 7, rotation: 1.1 });
  at(b, "coconut-palm", [-3500, -10_000], { variant: 2, seed: 12, rotation: 2.3 });
  for (const y of [-9500, -5500, -1500])
    at(b, "boxwood", [4600, y], { variant: 0, seed: Math.abs(y) % 7 });
  at(b, "tipuana", [-12_000, -14_000], { variant: 2, seed: 1 });
  at(b, "tipuana", [20_000, -14_000], { variant: 1, seed: 5, rotation: 1.4 });
  at(b, "cordyline", [-7500, -9000], { variant: 2, seed: 3 });
  at(b, "stachys", [-12_000, -6500], { variant: 2, seed: 2 });
  at(b, "guzmania", [-10_200, -7600], { variant: 1, seed: 6 });
};

const back = (b: Builder): void => {
  at(b, "coconut-palm", [2000, 15_000], { variant: 2, seed: 3 });
  at(b, "coconut-palm", [19_500, 13_000], { variant: 1, seed: 4 });
  at(b, "coconut-palm", [-7000, 13_000], { variant: 0, seed: 2 });
  at(b, "olive", [5000, 12_500], { variant: 1, seed: 2 });
  at(b, "banana", [9500, 11_800], { variant: 2, seed: 4 });
  at(b, "beccariophoenix", [11_000, 9400], { variant: 1, seed: 3, rotation: Math.PI });
};

/** The exterior scene; `name` is the project's name in the interface language. */
export const demoExterior = (name: string): ModelSnapshot => {
  const b = newBuilder();
  site(b);
  house(b);
  front(b);
  back(b);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: uuid(21, 1), name, latitude: -23.55, north: 0 },
    levels: [{ id: LEVEL, name: "Implantação", elevation: 0 }],
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES],
    elements: b.elements,
    views: [
      realisticView(uuid(24, 1), LEVEL, "Frente · 3D", {
        eye: { x: 21_000, y: -24_000, z: 5500 },
        target: { x: 4000, y: -3000, z: 2500 },
        hour: 16,
      }),
      realisticView(uuid(24, 2), LEVEL, "Quintal · 3D", {
        eye: { x: -9000, y: 23_000, z: 4500 },
        target: { x: 6000, y: 9000, z: 2500 },
        hour: 10,
      }),
    ],
    sheets: [],
  };
};
