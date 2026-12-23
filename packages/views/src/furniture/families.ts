/**
 * The furniture and fixture families of library v0 (M2.10, doc 07): parametric, so one family
 * covers every size. Ported from the reference board of the design canvas. Each family lists
 * its numeric parameters with defaults and limits; values out of range are clamped.
 */
import type { FurnitureParam } from "@grafita/core";
import { box, detail, disc, oval, place, type Part } from "./parts.ts";

export interface ParamSpec {
  readonly default: number;
  readonly min: number;
  readonly max: number;
}

export interface FurnitureFamily {
  readonly id: string;
  /** Library group, for the library panel. */
  readonly group: "living" | "dining" | "bedroom" | "office" | "bathroom" | "kitchen" | "landscape";
  readonly params: Readonly<Record<string, ParamSpec>>;
  readonly parts: (p: Readonly<Record<string, number>>) => readonly Part[];
}

const spec = (value: number, min: number, max: number): ParamSpec => ({ default: value, min, max });
const n = (p: Readonly<Record<string, number>>, key: string): number => p[key] ?? 0;

const chairParts = (): Part[] => [
  ...[-215, 175].flatMap((x) =>
    [-230, 190].map((y) => box(x, y, { w: 40, d: 40 }, { z0: 0, h: 440 })),
  ),
  box(-225, -240, { w: 450, d: 480 }, { z0: 420, h: 40 }),
  detail(box(-205, -195, { w: 410, d: 420 }, { z0: 460, h: 25 })),
  box(-225, -240, { w: 450, d: 40 }, { z0: 460, h: 420 }),
];

const chair: FurnitureFamily = { id: "chair", group: "dining", params: {}, parts: chairParts };

const armchair: FurnitureFamily = {
  id: "armchair",
  group: "living",
  params: { width: spec(820, 600, 1200) },
  parts: (p) => {
    const w = n(p, "width");
    return [
      box(0, 0, { w, d: 820 }, { z0: 0, h: 380 }),
      box(0, 0, { w, d: 180 }, { z0: 0, h: 780 }),
      box(0, 0, { w: 130, d: 820 }, { z0: 0, h: 600 }),
      box(w - 130, 0, { w: 130, d: 820 }, { z0: 0, h: 600 }),
      detail(box(140, 190, { w: w - 280, d: 610 }, { z0: 380, h: 90 })),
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
    length: spec(1880, 1800, 2200),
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
      parts.push(...place(chairParts(), x, -90, 0), ...place(chairParts(), x, d + 90, Math.PI));
    }
    if (n(p, "endChairs") >= 1) {
      parts.push(
        ...place(chairParts(), -90, d / 2, -Math.PI / 2),
        ...place(chairParts(), w + 90, d / 2, Math.PI / 2),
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

const wardrobe: FurnitureFamily = {
  id: "wardrobe",
  group: "bedroom",
  params: {
    width: spec(1800, 400, 4000),
    depth: spec(600, 350, 700),
    height: spec(2400, 1800, 2800),
  },
  parts: (p) => [box(0, 0, { w: n(p, "width"), d: n(p, "depth") }, { z0: 0, h: n(p, "height") })],
};

const toilet: FurnitureFamily = {
  id: "toilet",
  group: "bathroom",
  params: {},
  parts: () => [
    box(-190, 0, { w: 380, d: 180 }, { z0: 0, h: 800 }),
    oval(0, 430, { rx: 180, ry: 250 }, { z0: 0, h: 400 }),
    detail(oval(0, 450, { rx: 120, ry: 180 }, { z0: 400, h: 10 })),
  ],
};

const washbasin: FurnitureFamily = {
  id: "washbasin",
  group: "bathroom",
  params: { width: spec(600, 400, 1200), depth: spec(450, 350, 600) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    return [
      box(-w / 2, 0, { w, d }, { z0: 820, h: 30 }),
      detail(oval(0, d / 2, { rx: w * 0.3, ry: d * 0.3 }, { z0: 850, h: 5 })),
    ];
  },
};

const shower: FurnitureFamily = {
  id: "shower",
  group: "bathroom",
  params: { width: spec(900, 700, 1600), depth: spec(900, 700, 1600) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    return [
      box(0, 0, { w, d }, { z0: 0, h: 20 }),
      detail(disc(w / 2, d / 2, 40, { z0: 20, h: 2 })),
    ];
  },
};

const counter = (w: number, d: number): Part[] => [box(0, 0, { w, d }, { z0: 0, h: 900 })];

const kitchenSink: FurnitureFamily = {
  id: "kitchen-sink",
  group: "kitchen",
  params: { width: spec(1200, 600, 3000), depth: spec(600, 500, 700) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    return [
      ...counter(w, d),
      detail(box(w / 2 - 250, 80, { w: 500, d: d - 160 }, { z0: 900, h: 2 })),
    ];
  },
};

const stove: FurnitureFamily = {
  id: "stove",
  group: "kitchen",
  params: { width: spec(600, 500, 900) },
  parts: (p) => {
    const w = n(p, "width");
    const burners = [0.28, 0.72].flatMap((fx) =>
      [0.3, 0.7].map((fy) => detail(disc(w * fx, 600 * fy, 80, { z0: 900, h: 5 }))),
    );
    return [box(0, 0, { w, d: 600 }, { z0: 0, h: 900 }), ...burners];
  },
};

const fridge: FurnitureFamily = {
  id: "fridge",
  group: "kitchen",
  params: { width: spec(700, 550, 1000), height: spec(1800, 1200, 2100) },
  parts: (p) => [box(0, 0, { w: n(p, "width"), d: 700 }, { z0: 0, h: n(p, "height") })],
};

const plantParams = (diameter: number, height: number) => ({
  diameter: spec(diameter, 200, 20000),
  height: spec(height, 100, 30000),
});

const roundPlant = (id: string, d: number, h: number, inner: number): FurnitureFamily => ({
  id,
  group: "landscape",
  params: plantParams(d, h),
  parts: (p) => {
    const r = n(p, "diameter") / 2;
    const h = n(p, "height");
    return [disc(0, 0, r * inner, { z0: 0, h }), disc(0, 0, r, { z0: h * 0.5, h: h * 0.49 })];
  },
});

const tree = roundPlant("tree", 4000, 6000, 0.08);

const palm: FurnitureFamily = {
  ...roundPlant("palm", 3000, 5000, 0.06),
  parts: (p) => {
    const r = n(p, "diameter") / 2;
    const h = n(p, "height");
    const frond = detail(
      box(r * 0.01, -r * 0.001, { w: r * 0.79, d: r * 0.002 }, { z0: h * 0.99, h: h * 0.01 }),
    );
    return [
      disc(0, 0, r * 0.06, { z0: 0, h: h * 0.9 }),
      disc(0, 0, r, { z0: h * 0.8, h: h * 0.19 }),
      ...Array.from({ length: 8 }, (_, i) => place([frond], 0, 0, (i * Math.PI) / 4)[0] as Part),
    ];
  },
};

const shrub = roundPlant("shrub", 1200, 1000, 0.5);

const planterDimension = spec(600, 200, 5000);
const planter: FurnitureFamily = {
  id: "planter",
  group: "landscape",
  params: { width: planterDimension, depth: planterDimension, height: spec(500, 100, 3000) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    const h = n(p, "height");
    return [
      box(0, 0, { w, d }, { z0: 0, h: h * 0.99 }),
      detail(disc(w / 2, d / 2, Math.min(w, d) * 0.35, { z0: h * 0.99, h: h * 0.01 })),
    ];
  },
};

export const FURNITURE_FAMILIES: readonly FurnitureFamily[] = [
  ...[sofa, armchair, chair, diningTable, roundTable, bed, wardrobe, desk],
  ...[toilet, washbasin, shower, kitchenSink, stove, fridge],
  ...[tree, palm, shrub, planter],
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
