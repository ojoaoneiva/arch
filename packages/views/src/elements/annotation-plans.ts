/**
 * Plan representations of text, dimension chains and hatches.
 *
 * A dimension chain measures along u, the unit direction from its first point to its last.
 * Each point p projects onto the dimension line (base + u·t, t = (p − first)·u), which sits
 * `offset` mm along the left normal n. Extension lines run from near p to just past the line;
 * a 45° tick marks each foot, and each span's length (mm, rounded) is written above its middle.
 */
import {
  DIMENSION,
  HATCH,
  TEXT,
  vec2,
  type DimensionProps,
  type ElementId,
  type HatchProps,
  type TextProps,
  type Vec2,
} from "@grafita/core";
import { hatchSegments } from "@grafita/geometry";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import type { DrawingPrimitive, LinePrimitive } from "../primitives/primitives.ts";
import { metres } from "../view/view-format.ts";

const line = (
  source: ElementId,
  a: Vec2,
  b: Vec2,
  style: LinePrimitive["style"],
): LinePrimitive => ({
  kind: "line",
  source,
  a,
  b,
  style,
});

export const textPlan: PlanRepresentation = {
  kind: TEXT,
  draw: (element) => {
    const p = element.props as unknown as TextProps;
    return [
      {
        kind: "text",
        source: element.id,
        position: p.position,
        text: p.text,
        height: p.height,
        rotation: p.rotation,
        align: "left",
        style: "detail",
        ...(p.bold === true ? { bold: true as const } : {}),
      },
    ];
  },
};

/** The chain's frame: origin (first point), direction u and its left normal n. */
interface Frame {
  readonly o: Vec2;
  readonly u: Vec2;
  readonly n: Vec2;
}

/** The point t mm along u and s mm along n from the origin. */
const at = (f: Frame, t: number, s: number): Vec2 =>
  vec2(f.o.x + f.u.x * t + f.n.x * s, f.o.y + f.u.y * t + f.n.y * s);

/** Text direction that never reads upside down. */
const readable = (u: Vec2): number => {
  const angle = Math.atan2(u.y, u.x);
  return angle > Math.PI / 2 + 1e-9 || angle <= -Math.PI / 2 ? angle + Math.PI : angle;
};

/** Whole millimetres: joinery drawings are dimensioned in mm (doc 07). */
export const formatLength = (mm: number): string => String(Math.round(mm));

const along = (f: Frame, q: Vec2): number => (q.x - f.o.x) * f.u.x + (q.y - f.o.y) * f.u.y;
const across = (f: Frame, q: Vec2): number => (q.x - f.o.x) * f.n.x + (q.y - f.o.y) * f.n.y;

/** Extension line and 45° tick of one measured point. */
const pointMarks = (source: ElementId, f: Frame, q: Vec2, p: DimensionProps): LinePrimitive[] => {
  const side = p.offset >= 0 ? 1 : -1;
  const tick = p.textHeight * 0.4;
  const t = along(f, q);
  const foot = at(f, t, p.offset);
  const d = vec2((f.u.x + f.n.x) * tick, (f.u.y + f.n.y) * tick);
  return [
    line(
      source,
      at(f, t, across(f, q) + side * tick),
      at(f, t, p.offset + side * tick),
      "dimension",
    ),
    line(source, vec2(foot.x - d.x, foot.y - d.y), vec2(foot.x + d.x, foot.y + d.y), "dimension"),
  ];
};

interface Span {
  readonly f: Frame;
  readonly ts: readonly number[];
  readonly p: DimensionProps;
  readonly length: (mm: number) => string;
}

const spanTexts = (source: ElementId, { f, ts, p, length }: Span): DrawingPrimitive[] => {
  const side = p.offset >= 0 ? 1 : -1;
  const sorted = [...ts].sort((a, b) => a - b);
  return sorted.slice(1).flatMap((t, i) => {
    const from = sorted[i] as number;
    if (t - from < 1e-6) return [];
    return [
      {
        kind: "text" as const,
        source,
        position: at(f, (from + t) / 2, p.offset + side * p.textHeight * 0.5),
        text: length(t - from),
        height: p.textHeight,
        rotation: readable(f.u),
        align: "center" as const,
        style: "dimension" as const,
      },
    ];
  });
};

/**
 * A dimension chain. Plans write metres (M5B.15, the caller passes the interface's format);
 * joinery details pass whole millimetres.
 */
export const dimensionPrimitives = (
  source: ElementId,
  p: DimensionProps,
  format: (mm: number) => string = metres,
): DrawingPrimitive[] => {
  const first = p.points[0] as Vec2;
  const last = p.points.at(-1) as Vec2;
  const length = Math.hypot(last.x - first.x, last.y - first.y);
  if (length === 0) return [];
  const u = vec2((last.x - first.x) / length, (last.y - first.y) / length);
  const f: Frame = { o: first, u, n: vec2(-u.y, u.x) };
  const ts = p.points.map((q) => along(f, q));
  const dimensionLine = line(
    source,
    at(f, Math.min(...ts), p.offset),
    at(f, Math.max(...ts), p.offset),
    "dimension",
  );
  return [
    dimensionLine,
    ...p.points.flatMap((q) => pointMarks(source, f, q, p)),
    ...spanTexts(source, { f, ts, p, length: format }),
  ];
};

/** Dimensions written with `length` (the interface's metres or feet, M5B.15). */
export const createDimensionPlan = (length: (mm: number) => string): PlanRepresentation => ({
  kind: DIMENSION,
  draw: (element) =>
    dimensionPrimitives(element.id, element.props as unknown as DimensionProps, length),
});

export const dimensionPlan: PlanRepresentation = createDimensionPlan(metres);

export const hatchPlan: PlanRepresentation = {
  kind: HATCH,
  draw: (element) => {
    const p = element.props as unknown as HatchProps;
    if (p.pattern === "solid")
      return [
        { kind: "fill", source: element.id, ring: p.boundary, tone: "surface", style: "hatch" },
      ];
    const angles = p.pattern === "cross" ? [p.angle, p.angle + Math.PI / 2] : [p.angle];
    return angles.flatMap((angle) =>
      hatchSegments(p.boundary, angle, p.spacing).map(([a, b]) => line(element.id, a, b, "hatch")),
    );
  },
};
