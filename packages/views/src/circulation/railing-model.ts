/**
 * The railing in plan and 3D (M5B.21). Plan: two thin parallel lines 50 mm apart, the width of
 * the handrail. 3D: the handrail on top (50 × 50 mm), posts at the ends and about every 1.2 m,
 * and the infill under it: one glass panel per bay, or bars every 120 mm.
 */
import { RAILING, vec2, type Element, type RailingProps, type Vec2 } from "@grafita/core";
import { extrude, mergeMeshes, type Mesh } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";

const HALF = 25;
const POST_EVERY = 1200;
const BAR_EVERY = 120;
const BAR = 15;
const GLASS = 10;

interface Frame {
  readonly length: number;
  readonly along: Vec2;
  readonly across: Vec2;
}

const frameOf = ({ start, end }: RailingProps): Frame => {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const along =
    length === 0 ? vec2(1, 0) : vec2((end.x - start.x) / length, (end.y - start.y) / length);
  return { length, along, across: vec2(-along.y, along.x) };
};

const at = (p: RailingProps, f: Frame, s: number, t: number): Vec2 =>
  vec2(p.start.x + f.along.x * s + f.across.x * t, p.start.y + f.along.y * s + f.across.y * t);

/** A box along the run from `s0` to `s1`, `half` to each side of the axis. */
const strip = (p: RailingProps, f: Frame, [s0, s1]: readonly [number, number], half: number) => [
  at(p, f, s0, -half),
  at(p, f, s1, -half),
  at(p, f, s1, half),
  at(p, f, s0, half),
];

export const railingPlan: PlanRepresentation = {
  kind: RAILING,
  draw: (element: Element): readonly DrawingPrimitive[] => {
    const p = element.props as unknown as RailingProps;
    const f = frameOf(p);
    if (f.length === 0) return [];
    return [-HALF, HALF].map((t) => ({
      kind: "line",
      source: element.id,
      a: at(p, f, 0, t),
      b: at(p, f, f.length, t),
      style: "detail",
    }));
  },
};

/** Where the posts stand: both ends and evenly between, at most POST_EVERY apart. */
export const postStations = (length: number): number[] => {
  const bays = Math.max(1, Math.ceil(length / POST_EVERY));
  return Array.from({ length: bays + 1 }, (_, i) => (length * i) / bays);
};

const infill = (p: RailingProps, f: Frame, base: number, top: number): Mesh[] => {
  if (p.infill === "glass")
    return [extrude(strip(p, f, [0, f.length], GLASS / 2), base + 100, top)];
  const count = Math.max(1, Math.floor(f.length / BAR_EVERY));
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = (f.length * i) / count;
    return extrude(strip(p, f, [s - BAR / 2, s + BAR / 2], BAR / 2), base, top);
  });
};

export const RAILING_SOLIDS: readonly SolidRepresentation[] = [
  {
    kind: RAILING,
    solids: (element: Element): readonly Solid[] => {
      const p = element.props as unknown as RailingProps;
      const f = frameOf(p);
      if (f.length === 0) return [];
      const base = p.baseOffset;
      const rail = base + p.height;
      const posts = postStations(f.length).map((s) =>
        extrude(strip(p, f, [s - HALF, s + HALF], HALF), base, rail - 2 * HALF),
      );
      const handrail = extrude(strip(p, f, [0, f.length], HALF), rail - 2 * HALF, rail);
      const frame = mergeMeshes([handrail, ...posts]);
      const fill = mergeMeshes(infill(p, f, base, rail - 2 * HALF));
      return [
        { source: element.id, mesh: frame, material: "frame" },
        { source: element.id, mesh: fill, material: p.infill === "glass" ? "glass" : "frame" },
      ];
    },
  },
];
