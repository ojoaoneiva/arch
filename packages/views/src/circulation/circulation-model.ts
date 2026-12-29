/**
 * Stairs and ramps in plan and 3D (M5.2). Plan: the treads and the landing, and the walking
 * line cut by the plan (M5C.12); a ramp draws its
 * outline, the arrow and its slope. 3D: each tread is a block from the base to its top; a ramp
 * is a wedge.
 */
import {
  RAMP,
  STAIR,
  vec2,
  type Element,
  type RampProps,
  type StairProps,
  type Vec2,
} from "@grafita/core";
import { extrude, mergeMeshes, type Mesh } from "@grafita/geometry";
import type { DrawingPrimitive } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { Solid, SolidRepresentation } from "../solids/solids.ts";
import { outline, placedRect } from "../structure/structure-model.ts";
import { stairLayout } from "./stair-layout.ts";

/** Labels: 2 mm at 1:50. */
const LABEL_HEIGHT = 100;
const ARROW = 150;

export interface CirculationLabels {
  /** "SOBE". */
  readonly up: string;
  /** A slope as a percentage, in the interface language ("8,3%"). */
  readonly slope: (percent: number) => string;
}

const arrowHead = (source: Element["id"], from: Vec2, tip: Vec2): DrawingPrimitive[] => {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
  return [-1, 1].map((k) => ({
    kind: "line",
    source,
    a: tip,
    b: vec2(tip.x - ARROW * Math.cos(angle + k * 0.45), tip.y - ARROW * Math.sin(angle + k * 0.45)),
    style: "detail",
  }));
};

const walkLine = (source: Element["id"], path: readonly Vec2[]): DrawingPrimitive[] => {
  const lines: DrawingPrimitive[] = path.slice(1).map((b, i) => ({
    kind: "line",
    source,
    a: path[i] ?? b,
    b,
    style: "detail",
  }));
  const tip = path.at(-1);
  const before = path.at(-2);
  return tip === undefined || before === undefined
    ? lines
    : [...lines, ...arrowHead(source, before, tip)];
};

const label = (source: Element["id"], position: Vec2, text: string): DrawingPrimitive => ({
  kind: "text",
  source,
  position,
  text,
  height: LABEL_HEIGHT,
  rotation: 0,
  align: "center",
  style: "detail",
});

/** The plan cuts the stair this high, as the floor plan's cut plane. */
const CUT = 1200;
const DOT = 40;
const ZIG = 60;

const at = (a: Vec2, b: Vec2, k: number): Vec2 => vec2(a.x + b.x * k, a.y + b.y * k);

const polyline = (source: Element["id"], points: readonly Vec2[]): DrawingPrimitive[] =>
  points.slice(1).map((b, i) => ({ kind: "line", source, a: points[i] ?? b, b, style: "detail" }));

/**
 * The walking line of a stair cut by the plan (design standard): a dot at the foot, a straight
 * line up the first flight to the cut, the arrowhead there, and the break line across the
 * flight, a diagonal with a zigzag where the walking line meets it.
 */
const cutWalk = (source: Element["id"], p: StairProps): DrawingPrimitive[] => {
  const dir = vec2(Math.cos(p.rotation), Math.sin(p.rotation));
  const across = vec2(-dir.y, dir.x);
  const flight =
    p.shape === "straight"
      ? p.risers - 1
      : Math.max(1, p.firstFlight ?? Math.floor(p.risers / 2)) - 1;
  const steps = Math.max(1, Math.min(flight, Math.floor(CUT / p.riserHeight)));
  const foot = at(p.start, dir, p.tread / 2);
  const middle = at(p.start, dir, steps * p.tread);
  const half = p.width / 2;
  const slant = Math.min(p.tread * 0.6, half);
  const side = (k: number): Vec2 => at(at(middle, across, k * half), dir, k * slant);
  const length = Math.hypot(half, slant);
  const u = vec2(
    (across.x * half + dir.x * slant) / length,
    (across.y * half + dir.y * slant) / length,
  );
  const n = vec2(-u.y, u.x);
  const zig = [
    at(middle, u, -ZIG),
    at(at(middle, u, -ZIG * 0.3), n, ZIG),
    at(at(middle, u, ZIG * 0.3), n, -ZIG),
    at(middle, u, ZIG),
  ];
  const tip = at(middle, dir, -ZIG * 1.5);
  return [
    {
      kind: "arc",
      source,
      center: foot,
      radius: DOT,
      startAngle: 0,
      sweep: 2 * Math.PI,
      style: "detail",
    },
    ...walkLine(source, [at(foot, dir, DOT), tip]),
    ...polyline(source, [side(-1), ...zig, side(1)]),
  ];
};

export const createStairPlan = (): PlanRepresentation => ({
  kind: STAIR,
  draw: (element) => {
    const props = element.props as unknown as StairProps;
    const layout = stairLayout(props);
    const surfaces = [...layout.treads, ...(layout.landing === undefined ? [] : [layout.landing])];
    return [
      ...surfaces.flatMap((s) => outline(element.id, s.ring, "detail")),
      ...cutWalk(element.id, props),
    ];
  },
});

const rampFrame = (p: RampProps) => {
  const length = Math.hypot(p.end.x - p.start.x, p.end.y - p.start.y);
  const rotation = Math.atan2(p.end.y - p.start.y, p.end.x - p.start.x);
  const middle = vec2((p.start.x + p.end.x) / 2, (p.start.y + p.end.y) / 2);
  return { length, ring: placedRect(middle, rotation, length, p.width), middle };
};

export const createRampPlan = (labels: CirculationLabels): PlanRepresentation => ({
  kind: RAMP,
  draw: (element) => {
    const p = element.props as unknown as RampProps;
    const { length, ring, middle } = rampFrame(p);
    if (length === 0) return [];
    const [from, to] = p.rise >= 0 ? [p.start, p.end] : [p.end, p.start];
    const percent = (Math.abs(p.rise) / length) * 100;
    return [
      ...outline(element.id, ring, "detail"),
      ...walkLine(element.id, [from, to]),
      label(element.id, vec2(middle.x, middle.y + LABEL_HEIGHT), labels.slope(percent)),
    ];
  },
});

/** What a stair covers in plan: its treads and its landing. */
export const stairRings = (element: Element): readonly (readonly Vec2[])[] => {
  const layout = stairLayout(element.props as unknown as StairProps);
  return [...layout.treads, ...(layout.landing === undefined ? [] : [layout.landing])].map(
    (s) => s.ring,
  );
};

export const rampRing = (element: Element): readonly Vec2[] =>
  rampFrame(element.props as unknown as RampProps).ring;

/** A box whose top is `zStart` high at the start edge and `zEnd` at the end edge. */
export const wedge = (ring: readonly Vec2[], zStart: number, zEnd: number): Mesh => {
  const [a, b, c, d] = ring;
  if (a === undefined || b === undefined || c === undefined || d === undefined)
    return { positions: [], indices: [] };
  const top = [zStart, zEnd, zEnd, zStart];
  const positions = [
    ...ring.map((p) => [p.x, p.y, 0]),
    ...ring.map((p, i) => [p.x, p.y, top[i] ?? 0]),
  ].flat();
  const indices = [
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0,
    4, 3, 4, 7,
  ];
  return { positions, indices };
};

export const CIRCULATION_SOLIDS: readonly SolidRepresentation[] = [
  {
    kind: STAIR,
    solids: (element: Element): readonly Solid[] => {
      const layout = stairLayout(element.props as unknown as StairProps);
      const surfaces = [
        ...layout.treads,
        ...(layout.landing === undefined ? [] : [layout.landing]),
      ];
      const mesh = mergeMeshes(surfaces.map((s) => extrude(s.ring, 0, s.z)));
      return [{ source: element.id, mesh, material: "slab" }];
    },
  },
  {
    kind: RAMP,
    solids: (element: Element): readonly Solid[] => {
      const p = element.props as unknown as RampProps;
      const { length, ring } = rampFrame(p);
      if (length === 0 || p.rise === 0) return [];
      const [zs, ze] = p.rise > 0 ? [0, p.rise] : [-p.rise, 0];
      return [{ source: element.id, mesh: wedge(ring, zs, ze), material: "slab" }];
    },
  },
];
