/**
 * Cena de demonstração — exterior (M8): a single-storey house on a lot with a tropical garden,
 * every plant and object from the content library. Royal palms flank the gate, coconut palms
 * stand on the front lawn, areca clumps at the corners; a hedge closes the street side, box
 * balls and garden lamps line the path, flowers grow along the façade; boulders, a bench and
 * street lamps in front; yellow and purple ipês, a jacaranda and tropical trees in the back
 * garden, with a picnic table and a fire pit. Two saved 3D views in the realistic style.
 */
import {
  DEFAULT_VEGETATION,
  SNAPSHOT_VERSION,
  SPECIES_SIZE,
  STANDARD_TYPES,
  type ModelSnapshot,
  type VegetationSpecies,
} from "@grafita/core";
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
const QUARTER = Math.PI / 2;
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
  at(b, "royal-palm", [3600, -10_600], { variant: 1, seed: 2 });
  at(b, "royal-palm", [8400, -10_600], { variant: 0, seed: 9 });
  at(b, "coconut-palm", [-6000, -6500], { variant: 0, seed: 4 });
  at(b, "coconut-palm", [-10_500, -2500], { variant: 1, seed: 7, rotation: 1.1 });
  at(b, "coconut-palm", [-3500, -10_000], { variant: 2, seed: 12, rotation: 2.3 });
  at(b, "areca-palm", [-1700, -1700], { variant: 1, seed: 5 });
  at(b, "areca-palm", [13_700, -1700], { variant: 2, seed: 6 });
  at(b, "iron-gate", [6000, -12_500]);
  for (let x = -16_500; x < 26_000; x += 3150)
    if (x + 1600 < 4500 || x - 1600 > 7500)
      at(b, "hedge", [x, -12_500], { variant: 2, seed: Math.abs(x) % 97 });
  for (let y = -10_500; y < -800; y += 2000) {
    at(b, "boxwood-ball", [4900, y], { variant: 1, seed: Math.abs(y) % 89 });
    at(b, "boxwood-ball", [7100, y], { variant: 1, seed: (Math.abs(y) % 89) + 1 });
  }
  for (const y of [-9500, -5500, -1500]) at(b, "garden-lamp", [4600, y], { rotation: QUARTER });
  at(b, "street-lamp", [-12_000, -14_000]);
  at(b, "street-lamp", [20_000, -14_000]);
  at(b, "bench-wood", [-7500, -9000], { rotation: Math.PI });
  at(b, "boulder-flat", [-12_000, -6500], { rotation: 0.6 });
  at(b, "boulder", [-10_200, -7600], { rotation: 2.1 });
  at(b, "rocks-scatter", [-11_000, -5300], { seed: 3 });
  at(b, "shrub-dense", [17_000, -8000], { variant: 2, seed: 4 });
  at(b, "shrub-dense", [19_500, -4000], { variant: 0, seed: 8 });
  at(b, "monstera", [12_900, 1200], { variant: 2, seed: 2 });
  at(b, "philodendron-lobed", [-900, 1400], { variant: 2, seed: 3 });
};

/** Flowers along the façade on both sides of the door, a different plant every step. */
const beds = (b: Builder): void => {
  const flowers = ["gazania", "periwinkle", "gazania", "grass-tall", "periwinkle"] as const;
  let n = 0;
  for (let x = 400; x < 11_800; x += 380) {
    if (x > 5200 && x < 6800) continue;
    const model = flowers[n % flowers.length] ?? "gazania";
    at(b, model, [x, -650 - (n % 3) * 180], { variant: n % 5, seed: n * 37 + 1 });
    n += 1;
  }
  for (let i = 0; i < 24; i += 1)
    at(b, "grass-medium", [-8000 + (i % 6) * 420, -3500 - Math.floor(i / 6) * 380], {
      variant: i % 10,
      seed: i * 13 + 5,
    });
};

const tree = (b: Builder, species: VegetationSpecies, [x, y]: Xy, seed: number): void => {
  add(
    b,
    "vegetation",
    { ...DEFAULT_VEGETATION, species, position: point(x, y), seed, ...SPECIES_SIZE[species] },
    LEVEL,
  );
};

const back = (b: Builder): void => {
  tree(b, "ipe-yellow", [2000, 15_000], 3);
  tree(b, "ipe-purple", [10_500, 16_000], 5);
  at(b, "jacaranda", [19_500, 13_000], { seed: 4 });
  at(b, "tropical-tree-a", [-7000, 13_000], { seed: 2 });
  at(b, "tropical-tree-b", [-11_000, 6500], { seed: 6 });
  at(b, "picnic-table", [5000, 12_500], { rotation: QUARTER });
  at(b, "fire-pit", [9500, 11_800]);
  at(b, "outdoor-set", [11_000, 9400], { rotation: Math.PI });
  for (const x of [-15_000, -12_000, 23_000, 26_000])
    at(b, "shrub-dense", [x, 20_000], { variant: Math.abs(x) % 4, seed: Math.abs(x) % 91 });
};

/** The exterior scene; `name` is the project's name in the interface language. */
export const demoExterior = (name: string): ModelSnapshot => {
  const b = newBuilder();
  site(b);
  house(b);
  front(b);
  beds(b);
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
