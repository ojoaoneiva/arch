/**
 * The reference floor's furniture (M5C.12), measured on the design board like the walls
 * (model-plan.ts). Each piece is placed by the centre of its outline seen from above and by the
 * side its back faces ("N" is +y), so the board's positions carry over whatever the family's own
 * origin; `angle` turns it further (counter-clockwise, radians).
 */
import { furnitureParts } from "@grafita/views";
import { WIDTH } from "./model-plan.ts";

export type Facing = "N" | "S" | "E" | "W";

export interface PlanFurniture {
  readonly family: string;
  readonly at: readonly [number, number];
  readonly back: Facing;
  readonly angle?: number;
  readonly params?: Readonly<Record<string, number>>;
}

const f = (
  family: string,
  at: readonly [number, number],
  back: Facing,
  params?: Readonly<Record<string, number>>,
): PlanFurniture => (params === undefined ? { family, at, back } : { family, at, back, params });

/** Apartment 01. */
export const FURNITURE: readonly PlanFurniture[] = [
  // Suite
  f("bed", [1029, 9530], "W", { width: 1310, length: 1690, nightstands: 2 }),
  f("wardrobe", [2970, 9622], "E", { width: 2230, depth: 450 }),
  { ...f("armchair", [590, 7990], "N", { width: 600, depth: 600 }), angle: Math.PI / 6 },
  // Bathrooms
  f("shower", [525, 7040], "S", { width: 750, depth: 880 }),
  f("toilet", [1253, 6740], "S"),
  f("washbasin", [1929, 6605], "S", { width: 680, depth: 410 }),
  f("shower", [525, 3412], "N", { width: 750, depth: 855 }),
  f("toilet", [1253, 3724], "N"),
  f("washbasin", [1929, 3864], "N", { width: 680, depth: 400 }),
  // Bedrooms
  f("wardrobe", [1245, 6010], "N", { width: 2200, depth: 470 }),
  f("bed", [1021, 4618], "W", { width: 780, length: 1700, nightstands: 0 }),
  f("wardrobe", [1080, 2604], "N", { width: 1870, depth: 456 }),
  f("bed", [1029, 1289], "W", { width: 1300, length: 1690, nightstands: 2 }),
  f("desk", [2989, 600], "E", { width: 890, depth: 440 }),
  f("cabinet", [3099, 1484], "E", { width: 876, depth: 220, height: 1800 }),
  f("chair", [2753, 593], "W"),
  // Kitchen
  f("kitchen-sink", [5111, 10520], "N", { width: 1200, depth: 500 }),
  f("cabinet", [3938, 10520], "N", { width: 1146, depth: 500 }),
  f("cabinet", [5953, 10520], "N", { width: 484, depth: 500 }),
  f("cabinet", [3617, 8823], "W", { width: 638, depth: 505 }),
  f("stove", [3617, 9442], "W", { width: 600, depth: 505 }),
  f("cabinet", [3617, 10006], "W", { width: 528, depth: 505 }),
  f("cabinet", [5496, 8254], "N", { width: 1400, depth: 470 }),
  f("chair", [5301, 7830], "S"),
  f("chair", [5866, 7830], "S"),
  f("fridge", [5840, 8832], "E", { width: 600 }),
  // Service area
  f("washing-machine", [6700, 10520], "N", { width: 500, depth: 500 }),
  f("fridge", [8040, 10349], "E", { width: 594 }),
  f("kitchen-sink", [8140, 9630], "E", { width: 690, depth: 500 }),
  f("cabinet", [8140, 8989], "E", { width: 500, depth: 500 }),
  // Living and dining
  f("dining-table", [4822, 6066], "E", { width: 1190, depth: 785, chairsPerSide: 2 }),
  f("cabinet", [3502, 5346], "W", { width: 1377, depth: 283 }),
  f("armchair", [4854, 3822], "N", { width: 600, depth: 560 }),
  f("sofa", [3787, 2664], "W", { seats: 3, seatWidth: 510, depth: 740 }),
  f("desk", [4850, 2695], "W", { width: 954, depth: 559 }),
  f("cabinet", [6032, 2632], "E", { width: 1611, depth: 314, height: 500 }),
  f("tv", [6100, 2640], "E", { width: 970 }),
  // Balcony
  f("armchair", [3778, 1046], "W", { width: 531, depth: 519 }),
  f("plant", [3729, 468], "S", { diameter: 560 }),
  f("shaft", [7195, 820], "S", { width: 283, depth: 767, cross: 0 }),
];

const TURN: Readonly<Record<Facing, number>> = {
  S: 0,
  E: Math.PI / 2,
  N: Math.PI,
  W: (3 * Math.PI) / 2,
};
const MIRRORED: Readonly<Record<Facing, Facing>> = { S: "S", N: "N", E: "W", W: "E" };

export interface FurniturePlacement {
  readonly family: string;
  readonly params: Readonly<Record<string, number>>;
  readonly position: { readonly x: number; readonly y: number };
  readonly rotation: number;
  readonly mirrored: false;
  readonly elevation: 0;
}

/**
 * The furniture element's props for `piece`, mirrored across axis C when `mirror`: turned to
 * its back, then moved so that the centre of its outline lands on `at`.
 */
export const placement = (piece: PlanFurniture, mirror: boolean): FurniturePlacement => {
  const back = mirror ? MIRRORED[piece.back] : piece.back;
  const angle = (mirror ? -1 : 1) * (piece.angle ?? 0);
  const rotation = TURN[back] + angle;
  const params = piece.params ?? {};
  const base = {
    family: piece.family,
    params,
    rotation,
    mirrored: false as const,
    elevation: 0 as const,
  };
  const points = furnitureParts({ ...base, position: { x: 0, y: 0 } }).flatMap((p) => p.ring);
  const xs = points.map((q) => q.x);
  const ys = points.map((q) => q.y);
  const centre = {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
  const x = mirror ? WIDTH - piece.at[0] : piece.at[0];
  return { ...base, position: { x: x - centre.x, y: piece.at[1] - centre.y } };
};
