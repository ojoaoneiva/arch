/**
 * Ready cabinet runs of the library v1 (M4.5): usual Brazilian sizes in millimetres, MDF 18 mm
 * unless noted. The joinery tool places a copy; every value stays editable afterwards.
 */
import type { JoineryModule, JoineryProps } from "@grafita/core";

export type JoineryShape = Omit<JoineryProps, "name" | "position" | "rotation" | "mirrored">;

export interface JoineryPreset {
  readonly id: string;
  readonly group: "kitchen" | "bedroom" | "bathroom" | "living" | "office";
  readonly shape: JoineryShape;
}

const doors = (width: number, leaves = 1, shelves = 1): JoineryModule => ({
  width,
  shelves,
  drawers: 0,
  doors: "hinged",
  leaves,
});

const drawers = (width: number, count: number): JoineryModule => ({
  width,
  shelves: 0,
  drawers: count,
  doors: "none",
  leaves: 1,
});

const open = (width: number, shelves: number): JoineryModule => ({
  width,
  shelves,
  drawers: 0,
  doors: "none",
  leaves: 1,
});

const board = { thickness: 18, back: 6, material: "mdf-white" } as const;

export const JOINERY_PRESETS: readonly JoineryPreset[] = [
  {
    id: "kitchen-base",
    group: "kitchen",
    shape: {
      ...board,
      elevation: 0,
      height: 870,
      depth: 580,
      plinth: 100,
      drawerHeight: 180,
      modules: [drawers(450, 4), doors(800, 2), doors(600)],
    },
  },
  {
    id: "kitchen-wall",
    group: "kitchen",
    shape: {
      ...board,
      elevation: 1500,
      height: 700,
      depth: 350,
      plinth: 0,
      drawerHeight: 180,
      modules: [doors(600, 1, 2), doors(800, 2, 2), doors(600, 1, 2)],
    },
  },
  {
    id: "wardrobe",
    group: "bedroom",
    shape: {
      ...board,
      elevation: 0,
      height: 2400,
      depth: 600,
      plinth: 80,
      drawerHeight: 200,
      modules: [doors(900, 2, 4), { ...doors(900, 2, 2), drawers: 3 }, doors(600, 1, 5)],
    },
  },
  {
    id: "vanity",
    group: "bathroom",
    shape: {
      ...board,
      material: "mdf-wood",
      elevation: 300,
      height: 500,
      depth: 480,
      plinth: 0,
      drawerHeight: 240,
      modules: [drawers(800, 2)],
    },
  },
  {
    id: "tv-rack",
    group: "living",
    shape: {
      ...board,
      material: "mdf-wood",
      elevation: 0,
      height: 450,
      depth: 450,
      plinth: 60,
      drawerHeight: 180,
      modules: [doors(600, 1, 0), open(800, 0), drawers(600, 2)],
    },
  },
  {
    id: "bookcase",
    group: "office",
    shape: {
      ...board,
      elevation: 0,
      height: 2100,
      depth: 350,
      plinth: 60,
      drawerHeight: 180,
      modules: [open(800, 5), open(800, 5)],
    },
  },
];

export const joineryPreset = (id: string): JoineryPreset | undefined =>
  JOINERY_PRESETS.find((p) => p.id === id);

/** Board materials the panel offers; names are translated (material.<id>). */
export const JOINERY_MATERIALS = [
  "mdf-white",
  "mdf-wood",
  "mdf-grey",
  "mdf-black",
  "plywood",
] as const;
