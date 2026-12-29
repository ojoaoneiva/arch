/**
 * Cena de demonstração — interior (M8): a 7.20 × 5.40 m living and dining room. Oak planks on
 * the floor, off-white paint on the walls and a white ceiling (the library's PBR materials), a
 * picture window to the south and a smaller one over the sideboard. The furniture is the app's
 * own parametric families (a sofa, armchairs, a round table, a dining table with four chairs, a
 * sideboard); since 2026-12-27 the library holds only the author's plants, which stand around
 * the room in pots: areca, cordyline, guzmania and boxwood. Two saved 3D views in the realistic
 * style look across the room.
 */
import { SNAPSHOT_VERSION, STANDARD_TYPES, type ModelSnapshot } from "@grafita/core";
import { add, newBuilder, point, uuid, type Builder } from "./model-builder.ts";
import { box, doorIn, placer, realisticView, slab, windowIn, type Rect } from "./demo-common.ts";
import { placement, type PlanFurniture } from "./model-furniture.ts";

const LEVEL = uuid(11, 2);
const ROOM: Rect = [0, 0, 7200, 5400];
const HEIGHT = 2800;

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

const FURNITURE: readonly PlanFurniture[] = [
  { family: "sofa", at: [2200, 4900], back: "N", params: { seats: 3, seatWidth: 600, depth: 900 } },
  { family: "round-table", at: [2200, 3300], back: "S", params: { diameter: 800, chairs: 0 } },
  { family: "armchair", at: [1050, 3250], back: "W", params: { width: 800, depth: 800 } },
  { family: "armchair", at: [3400, 3250], back: "E", params: { width: 800, depth: 800 } },
  {
    family: "dining-table",
    at: [5800, 3100],
    back: "E",
    params: { width: 1600, depth: 900, chairsPerSide: 2 },
  },
  {
    family: "cabinet",
    at: [5900, 5160],
    back: "N",
    params: { width: 1800, depth: 450, height: 800 },
  },
];

const furniture = (b: Builder): void => {
  for (const piece of FURNITURE) add(b, "furniture", placement(piece, false), LEVEL);
};

const plants = (b: Builder): void => {
  const at = placer(b, LEVEL);
  at("areca", [400, 4900], { variant: 0, seed: 3 });
  at("areca", [400, 400], { variant: 0, seed: 8, rotation: 1.2 });
  at("cordyline", [3900, 4950], { variant: 0, seed: 5 });
  at("guzmania", [2200, 3300], { variant: 0, seed: 2, elevation: 750, scale: 0.6 });
  at("boxwood", [4950, 5150], { variant: 0, seed: 4, elevation: 800, scale: 0.4 });
  at("boxwood", [6850, 5150], { variant: 0, seed: 6, elevation: 800, scale: 0.4 });
};

/** The interior scene; `name` is the project's name in the interface language. */
export const demoInterior = (name: string): ModelSnapshot => {
  const b = newBuilder();
  shell(b);
  furniture(b);
  plants(b);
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
