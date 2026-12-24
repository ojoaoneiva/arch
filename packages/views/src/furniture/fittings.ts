/**
 * Fittings of the design's reference plan (M5C.12): a plain cabinet or counter, a television on
 * its stand, a potted plant seen from above, and a shaft (or any projected outline) drawn dashed
 * with its X. Same conventions as families.ts: origin at the back left corner, front towards +y.
 */
import { vec2 } from "@grafita/core";
import { box, dashed, dashedLine, detail, disc, type Part } from "./parts.ts";

type Params = Readonly<Record<string, number>>;
const n = (p: Params, key: string, fallback: number): number => p[key] ?? fallback;
const spec = (value: number, min: number, max: number) => ({ default: value, min, max });

/** A counter, a sideboard, a shelf or an island: one box. */
export const cabinet = {
  id: "cabinet",
  group: "kitchen" as const,
  params: {
    width: spec(1200, 200, 4000),
    depth: spec(600, 100, 1200),
    height: spec(900, 300, 2400),
  },
  parts: (p: Params): readonly Part[] => [
    box(0, 0, { w: n(p, "width", 1200), d: n(p, "depth", 600) }, { z0: 0, h: n(p, "height", 900) }),
  ],
};

/** A flat screen on a stand: the screen a thin band at the back, the stand in front of it. */
export const television = {
  id: "tv",
  group: "living" as const,
  params: { width: spec(1000, 500, 2200) },
  parts: (p: Params): readonly Part[] => {
    const w = n(p, "width", 1000);
    return [
      box(0, 0, { w, d: 50 }, { z0: 600, h: 600 }),
      detail(box(w * 0.3, 50, { w: w * 0.4, d: 60 }, { z0: 550, h: 60 })),
    ];
  },
};

const STAR_POINTS = 18;

/** A potted plant: a star of leaves around the pot. */
export const plant = {
  id: "plant",
  group: "living" as const,
  params: { diameter: spec(600, 200, 1500) },
  parts: (p: Params): readonly Part[] => {
    const r = n(p, "diameter", 600) / 2;
    const ring = Array.from({ length: 2 * STAR_POINTS }, (_, i) => {
      const t = (Math.PI * i) / STAR_POINTS;
      const k = i % 2 === 0 ? r : r * 0.35;
      return vec2(r + k * Math.cos(t), r + k * Math.sin(t));
    });
    return [{ ring, z0: 0, z1: 900 }, detail(disc(r, r, r * 0.18, { z0: 900, h: 5 }))];
  },
};

/** A shaft (or a projected outline when `cross` is 0): dashed, with its X. */
export const shaft = {
  id: "shaft",
  group: "bathroom" as const,
  params: { width: spec(600, 100, 4000), depth: spec(600, 100, 4000), cross: spec(1, 0, 1) },
  parts: (p: Params): readonly Part[] => {
    const [w, d] = [n(p, "width", 600), n(p, "depth", 600)];
    const outline = dashed(box(0, 0, { w, d }, { z0: 0, h: 0 }));
    if (n(p, "cross", 1) < 1) return [outline];
    return [outline, dashedLine(vec2(0, 0), vec2(w, d)), dashedLine(vec2(w, 0), vec2(0, d))];
  },
};
