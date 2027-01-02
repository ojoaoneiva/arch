/**
 * Cena de demonstração — casa ao entardecer (M11.16): the social wing of a house at late dusk, a
 * glass pavilion between a reflecting pool and a swimming pool. Only the back and the side
 * facades matter; the interior is a living and dining room open to both. Every material, light
 * and plant comes with the app. Five saved 3D views: the facade over the water, the living room,
 * the glass corner, the garden and the pool.
 */
import { SNAPSHOT_VERSION, STANDARD_TYPES, type ModelSnapshot, type Scene3d } from "@grafita/core";
import { newBuilder, uuid } from "./model-builder.ts";
import { realisticView } from "./demo-common.ts";
import { duskHouse } from "./demo-dusk-house.ts";
import { duskInterior } from "./demo-dusk-interior.ts";
import { duskGarden } from "./demo-dusk-garden.ts";
import { GROUND, UPPER } from "./demo-dusk-levels.ts";

type Xyz = readonly [number, number, number];

/** The sun 3° under the horizon in September, behind the garden. */
const DUSK: Partial<Scene3d> = { hour: 18.15, month: 9, weather: "clear" };

const view = (n: number, name: string, [eye, target]: readonly [Xyz, Xyz], lens: number) =>
  realisticView(uuid(44, n), GROUND, name, {
    eye: { x: eye[0], y: eye[1], z: eye[2] },
    target: { x: target[0], y: target[1], z: target[2] },
    lens,
    ...DUSK,
  });

const savedViews = () => [
  view(
    1,
    "Fachada · 3D",
    [
      [5400, -16_500, 1750],
      [4300, 2000, 2450],
    ],
    38,
  ),
  view(
    2,
    "Estar · 3D",
    [
      [4700, 700, 1650],
      [4900, 11_000, 1850],
    ],
    58,
  ),
  view(
    3,
    "Canto de vidro · 3D",
    [
      [5600, 7600, 1650],
      [10_300, 13_200, 1900],
    ],
    52,
  ),
  view(
    4,
    "Jardim · 3D",
    [
      [4000, 5200, 1650],
      [10_500, 12_800, 1750],
    ],
    52,
  ),
  view(
    5,
    "Piscina · 3D",
    [
      [11_200, 5000, 1700],
      [20_500, 15_500, 2500],
    ],
    48,
  ),
];

/** The house at dusk; `name` is the project's name in the interface language. */
export const demoDusk = (name: string): ModelSnapshot => {
  const b = newBuilder();
  duskHouse(b);
  duskInterior(b);
  duskGarden(b);
  return {
    version: SNAPSHOT_VERSION,
    // North turned so the sun sets beyond the garden, seen from the living room.
    project: { id: uuid(41, 1), name, latitude: -23.55, north: -2.2 },
    levels: [
      { id: GROUND, name: "Térreo", elevation: 0 },
      { id: UPPER, name: "Superior", elevation: 3800 },
    ],
    layers: [],
    blocks: [],
    assets: [],
    types: [...STANDARD_TYPES],
    elements: b.elements,
    views: savedViews(),
    sheets: [],
  };
};
