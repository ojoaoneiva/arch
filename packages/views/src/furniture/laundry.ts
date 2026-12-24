import { box, detail, disc, type Part } from "./parts.ts";

/** A top-loading washer, with its lid visible in plan and the body present in 3D. */
export const washingMachine = {
  id: "washing-machine",
  group: "kitchen" as const,
  params: {
    width: { default: 650, min: 500, max: 900 },
    depth: { default: 650, min: 500, max: 900 },
    height: { default: 950, min: 700, max: 1200 },
  },
  parts: (p: Readonly<Record<string, number>>): readonly Part[] => {
    const w = p["width"] ?? 650;
    const d = p["depth"] ?? 650;
    const h = p["height"] ?? 950;
    return [
      box(0, 0, { w, d }, { z0: 0, h }),
      detail(disc(w / 2, d / 2, Math.min(w, d) * 0.32, { z0: h, h: 2 })),
    ];
  },
};
