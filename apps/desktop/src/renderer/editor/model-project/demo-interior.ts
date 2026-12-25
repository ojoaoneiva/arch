/**
 * Cena de demonstração — interior (M8): a 7.20 × 5.40 m living and dining room furnished from
 * the content library. Oak planks on the floor, off-white paint on the walls and a white
 * ceiling (the library's PBR materials), a picture window to the south and a smaller one over
 * the sideboard; sofa, armchairs, coffee and side tables, a bookshelf, a dining table with four
 * chairs, pendants, a table lamp, frames, a clock, vases and potted plants. A saved 3D view in
 * the realistic style looks across the room from the dining corner.
 */
import { SNAPSHOT_VERSION, STANDARD_TYPES, type ModelSnapshot } from "@grafita/core";
import { add, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import { box, doorIn, placer, realisticView, slab, windowIn, type Rect } from "./demo-common.ts";

const LEVEL = uuid(11, 2);
const ROOM: Rect = [0, 0, 7200, 5400];
const HEIGHT = 2800;
const QUARTER = Math.PI / 2;

const shell = (b: Builder): void => {
  const walls = box(b, ROOM, HEIGHT, LEVEL);
  windowIn(b, { hostId: walls.south, at: 2200, width: 2800, height: 2000, sill: 300 }, LEVEL);
  // The north wall runs east to west: its window's centre is 1.30 m from the east corner.
  windowIn(b, { hostId: walls.north, at: 1300, width: 1600, height: 1200, sill: 1000 }, LEVEL);
  doorIn(b, { hostId: walls.west, at: 4500, width: 900, side: "right" }, LEVEL);
  slab(b, LEVEL, ROOM, { top: 0 });
  slab(b, LEVEL, ROOM, { top: HEIGHT + 150 });
  add(
    b,
    "room",
    {
      seed: point(3600, 2700),
      name: "Estar e jantar",
      number: "1",
      ceilingHeight: HEIGHT,
      floorMaterial: "floor-oak-planks",
      wallMaterial: "paint-off-white",
      ceilingMaterial: "paint-smooth-white",
    },
    LEVEL,
  );
};

const living = (b: Builder): void => {
  const at = placer(b, LEVEL);
  at("sofa-three-seat", [2200, 4760]);
  at("coffee-table-round", [2200, 3300]);
  at("vase-ceramic-b", [2050, 3250], { elevation: 491 });
  at("armchair-lounge", [1300, 3250], { rotation: QUARTER });
  at("armchair-modern", [3650, 3150], { rotation: -QUARTER });
  at("side-table", [3900, 4850]);
  at("table-lamp-pipe", [3900, 4850], { elevation: 551, rotation: -0.4 });
  at("pendant-modern", [2200, 3300], { elevation: HEIGHT - 952 });
  at("bookshelf", [380, 3300], { rotation: QUARTER });
  at("fern", [380, 3650], { variant: 3, elevation: 2063 });
  at("frame-a", [1600, 5315], { elevation: 1300 });
  at("frame-b", [2850, 5305], { elevation: 1450 });
  at("monstera", [1500, 700], { seed: 11 });
  at("pachira", [4100, 650], { variant: 7, seed: 5 });
};

const dining = (b: Builder): void => {
  const at = placer(b, LEVEL);
  at("dining-table", [5800, 3100], { rotation: QUARTER });
  for (const y of [2650, 3550]) {
    at("dining-chair", [4855, y], { rotation: QUARTER });
    at("dining-chair", [6745, y], { rotation: -QUARTER });
  }
  at("candlestick", [5800, 3000], { elevation: 877 });
  at("jug", [5750, 3350], { elevation: 877 });
  at("pendant-lantern", [5800, 3100], { elevation: HEIGHT - 878 });
  at("sideboard", [5900, 5045]);
  at("vase-ceramic-a", [5000, 5045], { elevation: 680 });
  at("books-encyclopedia", [6600, 5045], { elevation: 680 });
  at("wall-clock", [7025, 3100], { rotation: -QUARTER, elevation: 1500 });
  at("potted-plant-large", [6750, 650], { seed: 3 });
  at("calathea", [4550, 600], { seed: 8 });
};

/** The interior scene; `name` is the project's name in the interface language. */
export const demoInterior = (name: string): ModelSnapshot => {
  const b = newBuilder();
  shell(b);
  living(b);
  dining(b);
  return {
    version: SNAPSHOT_VERSION,
    project: { id: uuid(11, 1), name, latitude: -23.55, north: 0 },
    levels: [{ id: LEVEL, name: "Térreo", elevation: 0 }],
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES],
    elements: b.elements,
    views: [
      realisticView(uuid(14, 1), LEVEL, "Estar · 3D", {
        eye: { x: 6200, y: 1500, z: 1600 },
        target: { x: 1900, y: 4300, z: 900 },
      }),
      realisticView(uuid(14, 2), LEVEL, "Jantar · 3D", {
        eye: { x: 1200, y: 1300, z: 1600 },
        target: { x: 6000, y: 4200, z: 1000 },
      }),
    ],
    sheets: [],
  };
};
