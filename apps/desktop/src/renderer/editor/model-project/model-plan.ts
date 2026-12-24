/**
 * The model project's plan (M5B.8, design board "Planta baixa · desenho vetorial no padrão":
 * "PLANTA BAIXA – TIPO (2 APTOS POR ANDAR)"): one apartment, in millimetres, with axis A at
 * x = 0 and axis 4 at y = 0; the other apartment is its mirror about x = 8500. Axes 4.25 m
 * apart along x (A–E, 17.00 m) and 3.64 m along y (1–4, 10.92 m); walls 30 cm outside, 22 cm
 * between the units, 13 cm partitions. Data only, built into elements by model-project.ts.
 */

export type WallKind = "outer" | "party" | "partition";

/** A wall by its axis; `id` names it for the openings it hosts. */
export interface PlanWall {
  readonly id: string;
  readonly kind: WallKind;
  readonly start: readonly [number, number];
  readonly end: readonly [number, number];
}

export interface PlanOpening {
  readonly kind: "door" | "window";
  readonly wall: string;
  /** Distance of the opening's middle from the wall's start. */
  readonly at: number;
  readonly width: number;
  readonly side: "left" | "right";
  readonly operation?: string;
  readonly height?: number;
  readonly sill?: number;
  readonly leaves?: number;
}

export interface PlanRoom {
  readonly name: string;
  readonly seed: readonly [number, number];
  /** Library floor (M5B.21): herringbone in dry rooms, 23 cm tiles in wet ones, 48 cm elsewhere. */
  readonly floor: string;
}

export interface PlanFurniture {
  readonly family: string;
  readonly at: readonly [number, number];
  /** Quarter turns. */
  readonly turn?: number;
  readonly params?: Readonly<Record<string, number>>;
}

export const WIDTH = 17_000;
export const DEPTH = 10_920;
export const MIRROR_X = 8500;
export const AXES_X: readonly (readonly [string, number])[] = [
  ["A", 0],
  ["B", 4250],
  ["C", 8500],
  ["D", 12_750],
  ["E", 17_000],
];
export const AXES_Y: readonly (readonly [string, number])[] = [
  ["1", 10_920],
  ["2", 7280],
  ["3", 3640],
  ["4", 0],
];

/** Walls of the left apartment; "top" and "left" are the building's outer walls. */
export const WALLS: readonly PlanWall[] = [
  { id: "left", kind: "outer", start: [0, 0], end: [0, DEPTH] },
  { id: "bottom", kind: "outer", start: [0, 0], end: [3276, 0] },
  { id: "v1", kind: "partition", start: [3276, 0], end: [3276, DEPTH] },
  { id: "h3000", kind: "partition", start: [0, 3000], end: [3276, 3000] },
  { id: "h4400", kind: "partition", start: [0, 4400], end: [3276, 4400] },
  { id: "h6400", kind: "partition", start: [0, 6400], end: [3276, 6400] },
  { id: "h9400", kind: "partition", start: [0, 9400], end: [1600, 9400] },
  { id: "v1600", kind: "partition", start: [1600, 9400], end: [1600, DEPTH] },
  { id: "h1300", kind: "partition", start: [3276, 1300], end: [MIRROR_X, 1300] },
  { id: "h7600", kind: "partition", start: [3276, 7600], end: [7000, 7600] },
  { id: "v5600", kind: "partition", start: [5600, 7600], end: [5600, DEPTH] },
];

/** The top wall and the party wall are shared by both units, drawn once. */
export const SHARED_WALLS: readonly PlanWall[] = [
  { id: "top", kind: "outer", start: [0, DEPTH], end: [WIDTH, DEPTH] },
  { id: "party", kind: "party", start: [MIRROR_X, 0], end: [MIRROR_X, DEPTH] },
];

export const OPENINGS: readonly PlanOpening[] = [
  { kind: "door", wall: "v1", at: 2400, width: 800, side: "left" },
  { kind: "door", wall: "v1", at: 3700, width: 700, side: "left" },
  { kind: "door", wall: "v1", at: 5800, width: 800, side: "left" },
  { kind: "door", wall: "v1", at: 6900, width: 800, side: "left" },
  { kind: "door", wall: "h9400", at: 800, width: 700, side: "left" },
  { kind: "door", wall: "h7600", at: 1100, width: 800, side: "left" },
  { kind: "door", wall: "v5600", at: 700, width: 700, side: "right" },
  { kind: "door", wall: "h1300", at: 2600, width: 2400, side: "right", operation: "sliding" },
  { kind: "window", wall: "left", at: 1500, width: 1500, side: "right" },
  { kind: "window", wall: "left", at: 3700, width: 600, side: "right", height: 600, sill: 1500 },
  { kind: "window", wall: "left", at: 5400, width: 1200, side: "right" },
  { kind: "window", wall: "left", at: 7900, width: 1500, side: "right" },
  { kind: "window", wall: "top", at: 800, width: 600, side: "right", height: 600, sill: 1500 },
  { kind: "window", wall: "top", at: 4400, width: 1500, side: "right", sill: 1100, height: 1000 },
  { kind: "window", wall: "top", at: 6300, width: 800, side: "right", sill: 1100, height: 1000 },
];

/** The entrance from the building's hall, on the top wall. */
export const ENTRANCE: PlanOpening = {
  kind: "door",
  wall: "top",
  at: 7750,
  width: 900,
  side: "right",
};

export const ROOMS: readonly PlanRoom[] = [
  { name: "DORMITÓRIO", seed: [1638, 1500], floor: "wood-herringbone" },
  { name: "BANHO", seed: [1638, 3700], floor: "tile-23" },
  { name: "DORMITÓRIO", seed: [1638, 5400], floor: "wood-herringbone" },
  { name: "SUÍTE", seed: [1900, 7900], floor: "wood-herringbone" },
  { name: "BANHO", seed: [800, 10_150], floor: "tile-23" },
  { name: "VARANDA", seed: [5900, 650], floor: "tile-48" },
  { name: "ESTAR / JANTAR", seed: [5900, 3300], floor: "wood-herringbone" },
  { name: "CIRCULAÇÃO", seed: [5900, 6400], floor: "tile-48" },
  { name: "COZINHA", seed: [4400, 9300], floor: "tile-23" },
  { name: "ÁREA DE SERVIÇO", seed: [6300, 9300], floor: "tile-23" },
];

/** The balcony has a railing, not a wall; a separator closes its room along the edge. */
export const BALCONY = { from: 3276, to: MIRROR_X, y: 150 } as const;
/** Splits the living room from the circulation, where no wall stands. */
export const LIVING_EDGE = { from: 3276, to: MIRROR_X, y: 5200 } as const;

export const FURNITURE: readonly PlanFurniture[] = [
  // Beds lie along x with the headboard on the outer wall's inner face (x = 150); the small
  // bedroom has no room for nightstands.
  { family: "bed", at: [160, 2190], turn: 3 },
  { family: "bed", at: [160, 6090], turn: 3, params: { nightstands: 0 } },
  { family: "bed", at: [160, 8590], turn: 3 },
  { family: "sofa", at: [5900, 2200], turn: 2 },
  { family: "dining-table", at: [5900, 4300] },
  { family: "toilet", at: [500, 3700], turn: 3 },
  { family: "washbasin", at: [2700, 3700], turn: 1 },
  { family: "toilet", at: [500, 10_300], turn: 3 },
  { family: "kitchen-sink", at: [4400, 10_500], turn: 2 },
  { family: "stove", at: [3800, 9000], turn: 3 },
  { family: "fridge", at: [5100, 8100], turn: 1 },
];
