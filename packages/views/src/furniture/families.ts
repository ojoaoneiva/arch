/**
 * The furniture and fixture families of library v0 (M2.10, doc 07): parametric, so one family
 * covers every size. Ported from the reference board of the design canvas. Each family lists
 * its numeric parameters with defaults and limits; values out of range are clamped.
 */
import { vec2, type FurnitureParam } from "@grafita/core";
import { cabinet, plant, shaft, television } from "./fittings.ts";
import { fridge, kitchenSink, shower, stove, toilet, washbasin } from "./fixtures.ts";
import { washingMachine } from "./laundry.ts";
import { box, detail, disc, place, seeThrough, type Part } from "./parts.ts";

export interface ParamSpec {
  readonly default: number;
  readonly min: number;
  readonly max: number;
}

export interface FurnitureFamily {
  readonly id: string;
  /** Library group, for the library panel. */
  readonly group: "living" | "dining" | "bedroom" | "office" | "bathroom" | "kitchen";
  readonly params: Readonly<Record<string, ParamSpec>>;
  readonly parts: (p: Readonly<Record<string, number>>) => readonly Part[];
}

const spec = (value: number, min: number, max: number): ParamSpec => ({ default: value, min, max });
const n = (p: Readonly<Record<string, number>>, key: string): number => p[key] ?? 0;

const BACK_POINTS = 9;

/** The chair's back seen from above (reference board): a band bowed outwards. */
const curvedBack = (): Part => {
  const t = Array.from({ length: BACK_POINTS }, (_, i) => -1 + (2 * i) / (BACK_POINTS - 1));
  const bow = (x: number): number => 45 * (1 - x * x);
  const outer = t.map((x) => vec2(225 * x, -240 - bow(x)));
  const inner = [...t].reverse().map((x) => vec2(215 * x, -200 - bow(x)));
  return { ring: [...outer, ...inner], z0: 460, z1: 880 };
};

const chairParts = (): Part[] => [
  ...[-215, 175].flatMap((x) =>
    [-230, 190].map((y) => box(x, y, { w: 40, d: 40 }, { z0: 0, h: 440 })),
  ),
  box(-225, -240, { w: 450, d: 480 }, { z0: 420, h: 40 }),
  detail(box(-205, -195, { w: 410, d: 420 }, { z0: 460, h: 25 })),
  curvedBack(),
];

const chair: FurnitureFamily = { id: "chair", group: "dining", params: {}, parts: chairParts };

const armchair: FurnitureFamily = {
  id: "armchair",
  group: "living",
  params: { width: spec(820, 500, 1200), depth: spec(820, 500, 1100) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    return [
      box(0, 0, { w, d }, { z0: 0, h: 380 }),
      box(0, 0, { w, d: 150 }, { z0: 0, h: 780 }),
      box(0, 0, { w: 90, d }, { z0: 0, h: 600 }),
      box(w - 90, 0, { w: 90, d }, { z0: 0, h: 600 }),
      detail(box(100, 160, { w: w - 200, d: d - 180 }, { z0: 380, h: 90 })),
    ];
  },
};

const sofa: FurnitureFamily = {
  id: "sofa",
  group: "living",
  params: { seats: spec(3, 1, 6), seatWidth: spec(620, 450, 900), depth: spec(920, 700, 1200) },
  parts: (p) => {
    const seats = Math.round(n(p, "seats"));
    const seatW = n(p, "seatWidth");
    const depth = n(p, "depth");
    const arm = 150;
    const w = 2 * arm + seats * seatW;
    const parts = [
      box(0, 0, { w, d: depth }, { z0: 0, h: 380 }),
      box(0, 0, { w, d: 210 }, { z0: 0, h: 800 }),
      box(0, 0, { w: arm, d: depth }, { z0: 0, h: 620 }),
      box(w - arm, 0, { w: arm, d: depth }, { z0: 0, h: 620 }),
    ];
    for (let i = 0; i < seats; i += 1) {
      parts.push(
        detail(
          box(arm + i * seatW + 8, 220, { w: seatW - 16, d: depth - 240 }, { z0: 380, h: 90 }),
        ),
      );
    }
    return parts;
  },
};

const bed: FurnitureFamily = {
  id: "bed",
  group: "bedroom",
  params: {
    width: spec(1380, 780, 2000),
    length: spec(1880, 1600, 2200),
    nightstands: spec(2, 0, 2),
  },
  parts: (p) => {
    const w = n(p, "width");
    const l = n(p, "length");
    const parts = [
      box(0, 0, { w, d: l }, { z0: 0, h: 300 }),
      box(0, 0, { w, d: 80 }, { z0: 0, h: 1000 }),
      box(20, 90, { w: w - 40, d: l - 110 }, { z0: 300, h: 220 }),
      detail(box(20, 690, { w: w - 40, d: l - 710 }, { z0: 520, h: 40 })),
    ];
    const pillows = w >= 1300 ? 2 : 1;
    const pw = (w - 120) / pillows - 40 * (pillows - 1);
    for (let i = 0; i < pillows; i += 1) {
      parts.push(detail(box(60 + i * (pw + 80), 140, { w: pw, d: 420 }, { z0: 520, h: 120 })));
    }
    if (n(p, "nightstands") >= 1)
      parts.push(box(w + 30, 20, { w: 450, d: 400 }, { z0: 0, h: 520 }));
    if (n(p, "nightstands") >= 2) parts.push(box(-480, 20, { w: 450, d: 400 }, { z0: 0, h: 520 }));
    return parts;
  },
};

const legs = (w: number, d: number, h: number): Part[] =>
  [60, w - 120].flatMap((x) => [60, d - 120].map((y) => box(x, y, { w: 60, d: 60 }, { z0: 0, h })));

/** How far a chair's middle sits under the table top: the back and a third of the seat show. */
const TUCK = 50;

const diningTable: FurnitureFamily = {
  id: "dining-table",
  group: "dining",
  params: {
    width: spec(1600, 700, 3600),
    depth: spec(900, 600, 1400),
    chairsPerSide: spec(2, 0, 6),
    endChairs: spec(1, 0, 1),
  },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    const perSide = Math.round(n(p, "chairsPerSide"));
    const parts = [...legs(w, d, 720), box(0, 0, { w, d }, { z0: 720, h: 30 })];
    for (let i = 0; i < perSide; i += 1) {
      const x = (w * (i + 0.5)) / perSide;
      parts.push(...place(chairParts(), x, TUCK, 0), ...place(chairParts(), x, d - TUCK, Math.PI));
    }
    if (n(p, "endChairs") >= 1) {
      parts.push(
        ...place(chairParts(), TUCK, d / 2, -Math.PI / 2),
        ...place(chairParts(), w - TUCK, d / 2, Math.PI / 2),
      );
    }
    return parts;
  },
};

const roundTable: FurnitureFamily = {
  id: "round-table",
  group: "dining",
  params: { diameter: spec(1200, 600, 2000), chairs: spec(4, 0, 10) },
  parts: (p) => {
    const r = n(p, "diameter") / 2;
    const seats = Math.round(n(p, "chairs"));
    const parts = [
      disc(0, 0, 60, { z0: 0, h: 720 }),
      disc(0, 0, r * 0.45, { z0: 0, h: 20 }),
      disc(0, 0, r, { z0: 720, h: 30 }),
    ];
    for (let i = 0; i < seats; i += 1) {
      const t = (2 * Math.PI * i) / seats + Math.PI / Math.max(seats, 1);
      parts.push(
        ...place(chairParts(), (r + 90) * Math.cos(t), (r + 90) * Math.sin(t), t + Math.PI / 2),
      );
    }
    return parts;
  },
};

const desk: FurnitureFamily = {
  id: "desk",
  group: "office",
  params: { width: spec(1200, 600, 2400), depth: spec(600, 450, 900) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    return [...legs(w, d, 720), box(0, 0, { w, d }, { z0: 720, h: 30 })];
  },
};

const HANGER_STEP = 120;
const HANGER_WIDTH = 90;

/** The hangers seen from above (reference board): narrow V's across the depth, side by side. */
const hangers = (w: number, d: number): Part[] => {
  const count = Math.max(0, Math.floor((w - 80) / HANGER_STEP));
  const first = (w - (count - 1) * HANGER_STEP) / 2;
  return Array.from({ length: count }, (_, i): Part => {
    const x = first + i * HANGER_STEP;
    const half = HANGER_WIDTH / 2;
    const ring = [vec2(x - half, d * 0.08), vec2(x + half, d * 0.08), vec2(x, d * 0.92)];
    return { ring, z0: 1690, z1: 1692 };
  });
};

const wardrobe: FurnitureFamily = {
  id: "wardrobe",
  group: "bedroom",
  params: {
    width: spec(1800, 400, 4000),
    depth: spec(600, 350, 700),
    height: spec(2400, 1800, 2800),
  },
  parts: (p) => [
    seeThrough(
      box(0, 0, { w: n(p, "width"), d: n(p, "depth") }, { z0: 0, h: n(p, "height") }),
      "inside",
    ),
    ...hangers(n(p, "width"), n(p, "depth")),
  ],
};

export const FURNITURE_FAMILIES: readonly FurnitureFamily[] = [
  sofa,
  armchair,
  chair,
  diningTable,
  roundTable,
  bed,
  wardrobe,
  desk,
  toilet,
  washbasin,
  shower,
  kitchenSink,
  stove,
  fridge,
  washingMachine,
  cabinet,
  television,
  plant,
  shaft,
];

const byId = new Map(FURNITURE_FAMILIES.map((family) => [family.id, family]));

export const furnitureFamily = (id: string): FurnitureFamily | undefined => byId.get(id);

/** Parameters with defaults filled in and every value clamped to its limits. */
export const resolveParams = (
  family: FurnitureFamily,
  given: Readonly<Record<string, FurnitureParam>>,
): Readonly<Record<string, number>> =>
  Object.fromEntries(
    Object.entries(family.params).map(([key, s]) => {
      const value = given[key];
      const number = typeof value === "number" && Number.isFinite(value) ? value : s.default;
      return [key, Math.min(s.max, Math.max(s.min, number))];
    }),
  );

/** Default parameters of a family, for a new placement. */
export const defaultParams = (family: FurnitureFamily): Readonly<Record<string, number>> =>
  Object.fromEntries(Object.entries(family.params).map(([key, s]) => [key, s.default]));
