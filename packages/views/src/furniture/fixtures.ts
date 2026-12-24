/**
 * The bathroom and kitchen fixtures of library v0 (M2.10): toilet, washbasin, shower, sink,
 * stove and fridge. Same conventions as families.ts: origin at the back left corner (the middle
 * of the back for the toilet and the washbasin), front towards +y.
 */
import type { FurnitureFamily } from "./families.ts";
import { box, detail, disc, oval, seeThrough, type Part } from "./parts.ts";

const spec = (value: number, min: number, max: number) => ({ default: value, min, max });
const n = (p: Readonly<Record<string, number>>, key: string): number => p[key] ?? 0;

export const toilet: FurnitureFamily = {
  id: "toilet",
  group: "bathroom",
  params: {},
  parts: () => [
    box(-190, 0, { w: 380, d: 180 }, { z0: 0, h: 800 }),
    oval(0, 430, { rx: 180, ry: 250 }, { z0: 0, h: 400 }),
    detail(oval(0, 450, { rx: 120, ry: 180 }, { z0: 400, h: 10 })),
  ],
};

export const washbasin: FurnitureFamily = {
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

export const shower: FurnitureFamily = {
  id: "shower",
  group: "bathroom",
  params: { width: spec(900, 700, 1600), depth: spec(900, 700, 1600) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    // The floor shows through; the glass closes the open side, the head hangs on its arm.
    return [
      seeThrough(box(0, 0, { w, d }, { z0: 0, h: 20 }), "all"),
      detail(box(w / 2 - 5, 0, { w: 10, d: 220 }, { z0: 2000, h: 20 })),
      detail(disc(w / 2, 280, 70, { z0: 2000, h: 20 })),
    ];
  },
};

const counter = (w: number, d: number): Part[] => [box(0, 0, { w, d }, { z0: 0, h: 900 })];

export const kitchenSink: FurnitureFamily = {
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

export const stove: FurnitureFamily = {
  id: "stove",
  group: "kitchen",
  params: { width: spec(600, 500, 900), depth: spec(600, 450, 700) },
  parts: (p) => {
    const w = n(p, "width");
    const d = n(p, "depth");
    const burners = [0.28, 0.72].flatMap((fx) =>
      [0.3, 0.7].map((fy) => detail(disc(w * fx, d * fy, 80, { z0: 900, h: 5 }))),
    );
    return [box(0, 0, { w, d }, { z0: 0, h: 900 }), ...burners];
  },
};

export const fridge: FurnitureFamily = {
  id: "fridge",
  group: "kitchen",
  params: { width: spec(700, 550, 1000), height: spec(1800, 1200, 2100) },
  parts: (p) => [box(0, 0, { w: n(p, "width"), d: 700 }, { z0: 0, h: n(p, "height") })],
};
