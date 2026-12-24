/**
 * The reference floor (design board "Planta baixa · desenho vetorial no padrão", M5C.12): two
 * mirrored apartments around an internal circulation core, 17,00 × 10,92 m between the axes.
 * Every position was measured on the board (scale from the outer walls' axes) and rounded to the
 * centimetre; where a drawing is not to scale (beds, stools), real sizes win at the same place.
 *
 * Coordinates are millimetres, with axis A at x = 0 and axis 4 at y = 0; walls are given by
 * their centre lines. This file holds apartment 01 (left); apartment 02 is its mirror across
 * axis C (x = 8500). The core, which is not symmetric, is in model-core.ts.
 */
export type WallKind = "outer" | "party" | "partition" | "light" | "stair";

export interface PlanWall {
  readonly id: string;
  readonly kind: WallKind;
  readonly start: readonly [number, number];
  readonly end: readonly [number, number];
}

/** An opening on `wall`; `at` is its centre, measured from the wall's start. */
export interface PlanOpening {
  readonly kind: "door" | "window";
  readonly wall: string;
  readonly at: number;
  readonly width: number;
  /** The leaf opens to this side of the wall's direction (doors). */
  readonly side: "left" | "right";
  readonly hinge?: "start" | "end";
  readonly operation?: string;
  readonly height?: number;
  readonly sill?: number;
}

export interface PlanRoom {
  readonly name: string;
  /** The label point, inside the room. */
  readonly seed: readonly [number, number];
  readonly floor: string;
}

export type Segment = readonly [number, number, number, number];

export const WIDTH = 17_000;
export const DEPTH = 10_920;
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

/** Wall lines that cross the plan's middle (not mirrored). */
export const SHARED_WALLS: readonly PlanWall[] = [
  { id: "top", kind: "outer", start: [0, DEPTH], end: [WIDTH, DEPTH] },
];

/** Apartment 01's walls. */
export const WALLS: readonly PlanWall[] = [
  { id: "left", kind: "outer", start: [0, 0], end: [0, DEPTH] },
  { id: "bottom", kind: "outer", start: [0, 0], end: [3431, 0] },
  { id: "west-low", kind: "partition", start: [3290, 0], end: [3290, 6321] },
  { id: "west-high", kind: "partition", start: [3290, 7565], end: [3290, DEPTH] },
  { id: "suite", kind: "partition", start: [0, 7565], end: [3290, 7565] },
  { id: "upper-bath-side", kind: "partition", start: [2352, 6321], end: [2352, 7565] },
  { id: "middle", kind: "partition", start: [0, 6321], end: [3290, 6321] },
  { id: "upper-niche", kind: "light", start: [150, 6541], end: [933, 6541] },
  { id: "upper-niche-end", kind: "light", start: [881, 6321], end: [881, 6541] },
  { id: "lower", kind: "partition", start: [0, 4135], end: [3290, 4135] },
  { id: "lower-niche", kind: "light", start: [150, 3895], end: [936, 3895] },
  { id: "lower-niche-end", kind: "light", start: [886, 3895], end: [886, 4135] },
  { id: "lower-bath-side", kind: "partition", start: [2352, 2905], end: [2352, 4135] },
  { id: "lower-bath", kind: "partition", start: [0, 2905], end: [2352, 2905] },
  { id: "kitchen", kind: "partition", start: [3290, 8428], end: [3874, 8428] },
  { id: "balcony", kind: "party", start: [3290, 1550], end: [7512, 1550] },
  { id: "unit-core", kind: "party", start: [6306, 1550], end: [6306, DEPTH] },
];

const HIGH = { sill: 1500, height: 600 } as const;

export const OPENINGS: readonly PlanOpening[] = [
  { kind: "window", wall: "left", at: 3425, width: 510, side: "right", ...HIGH },
  { kind: "window", wall: "left", at: 5205, width: 1360, side: "right" },
  { kind: "window", wall: "left", at: 7011, width: 520, side: "right", ...HIGH },
  { kind: "window", wall: "bottom", at: 1367, width: 1380, side: "right" },
  { kind: "window", wall: "top", at: 1371, width: 1380, side: "right" },
  { kind: "window", wall: "top", at: 5245, width: 1380, side: "right", sill: 1100, height: 1000 },
  { kind: "window", wall: "top", at: 7098, width: 1070, side: "right", sill: 1100, height: 1000 },
  { kind: "window", wall: "balcony", at: 1539, width: 2060, side: "right", sill: 0, height: 2100 },
  { kind: "window", wall: "balcony", at: 3652, width: 790, side: "right", sill: 1000 },
  { kind: "door", wall: "west-low", at: 3670, width: 700, side: "left", hinge: "end" },
  { kind: "door", wall: "west-high", at: 440, width: 700, side: "left", hinge: "start" },
  { kind: "door", wall: "suite", at: 1947, width: 600, side: "right", hinge: "end" },
  { kind: "door", wall: "middle", at: 2818, width: 700, side: "right", hinge: "end" },
  { kind: "door", wall: "lower-bath-side", at: 394, width: 600, side: "left", hinge: "start" },
  { kind: "door", wall: "unit-core", at: 3133, width: 800, side: "left", hinge: "start" },
  { kind: "door", wall: "unit-core", at: 8070, width: 700, side: "right", hinge: "end" },
];

export const ROOMS: readonly PlanRoom[] = [
  { name: "SUÍTE", seed: [1756, 8420], floor: "wood-herringbone" },
  { name: "BANHO", seed: [1575, 7120], floor: "tile-23" },
  { name: "DORMITÓRIO", seed: [1670, 5400], floor: "wood-herringbone" },
  { name: "BANHO", seed: [1575, 3330], floor: "tile-23" },
  { name: "DORMITÓRIO", seed: [2420, 1350], floor: "wood-herringbone" },
  { name: "COZINHA", seed: [4875, 9450], floor: "tile-23" },
  { name: "ÁREA DE SERVIÇO", seed: [7153, 9330], floor: "tile-23" },
  { name: "ESTAR / JANTAR", seed: [4680, 4640], floor: "wood-herringbone" },
  { name: "VARANDA", seed: [5170, 790], floor: "tile-48" },
];

/** Where the kitchen's tiles meet the living room's wood, and the balcony's open edges. */
export const SEPARATORS: readonly Segment[] = [
  [3874, 8428, 6306, 8428],
  [3431, 0, 6193, 0],
  [6930, 0, 6930, 1550],
];

/** The balcony's railing on the facade and the glass screen at its end. */
export const RAILINGS: readonly Segment[] = [
  [3431, 0, 6193, 0],
  [6930, 150, 6930, 1453],
];
