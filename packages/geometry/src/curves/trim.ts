/**
 * Trim: cut a curve at its crossings with the cutting curves and drop the piece under the
 * click. On an open curve the ends count as cuts; on a closed one (circle, closed polyline) the
 * pieces wrap around, so one cut is not enough: it needs at least two.
 */
import type { Vec2 } from "@grafita/core";
import { lineLineHit, lineCircleParameters, onArcSweep } from "../intersect/intersect.ts";
import {
  arcParameter,
  isClosed,
  nearestParameter,
  parameterSpan,
  pointAt,
  segmentsOfPath,
  type ArcCurve,
  type Curve,
  type PathCurve,
} from "./curve.ts";

const EPS = 1e-9;
const inUnit = (t: number): boolean => t >= -EPS && t <= 1 + EPS;
const TAU = 2 * Math.PI;

/** Parameters t on segment (a, b), and the crossing points, where it meets `cutter`. */
const segmentHits = (a: Vec2, b: Vec2, cutter: Curve): number[] => {
  if (cutter.kind === "path") {
    return segmentsOfPath(cutter).flatMap(([c, d]) => {
      const hit = lineLineHit(a, b, c, d);
      return hit !== undefined && inUnit(hit.t) && inUnit(hit.u) ? [hit.t] : [];
    });
  }
  return lineCircleParameters(a, b, cutter.center, cutter.radius).filter((t) => {
    if (!inUnit(t)) return false;
    const p = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    return isClosed(cutter) || onArcSweep(cutter.center, cutter.startAngle, cutter.sweep, p);
  });
};

const pathCuts = (path: PathCurve, cutters: readonly Curve[]): number[] =>
  segmentsOfPath(path).flatMap(([a, b], i) =>
    cutters.flatMap((cutter) => segmentHits(a, b, cutter).map((t) => i + t)),
  );

/** Points where the cutter crosses the arc's circle (then filtered to the arc's sweep). */
const arcCuts = (arc: ArcCurve, cutters: readonly Curve[]): number[] =>
  cutters.flatMap((cutter) => {
    const paths = cutter.kind === "path" ? segmentsOfPath(cutter) : [];
    const points = paths.flatMap(([a, b]) =>
      lineCircleParameters(a, b, arc.center, arc.radius)
        .filter(inUnit)
        .map((t) => ({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) })),
    );
    return points.map((p) => arcParameter(arc, p)).filter((s) => s <= 1 + EPS);
  });

/** Sorted, distinct cut parameters of `curve` against `cutters` (arc-arc crossings: later). */
export const cutParameters = (curve: Curve, cutters: readonly Curve[]): number[] => {
  const raw = curve.kind === "path" ? pathCuts(curve, cutters) : arcCuts(curve, cutters);
  const sorted = [...raw].sort((x, y) => x - y);
  return sorted.filter((s, i) => i === 0 || s - (sorted[i - 1] as number) > 1e-7);
};

export type Interval = readonly [from: number, to: number];

/**
 * The intervals kept after removing the one that contains `click`. On a closed curve the kept
 * interval may wrap past the end (`to` > span). Undefined when nothing can be trimmed.
 */
export const keptIntervals = (
  cuts: readonly number[],
  click: number,
  span: number,
  closed: boolean,
): Interval[] | undefined => {
  const inner = cuts.filter((s) => s > EPS && s < span - EPS);
  if (closed) {
    const all = cuts.filter((s) => s >= -EPS && s <= span + EPS);
    if (all.length < 2) return undefined;
    const after = all.find((s) => s > click) ?? (all[0] as number) + span;
    const before = [...all].reverse().find((s) => s <= click) ?? (all.at(-1) as number) - span;
    // Keep from the cut after the click, around the end, to the cut before it.
    const shift = after >= span ? span : 0;
    return [[after - shift, before + span - shift]];
  }
  const after = inner.find((s) => s > click);
  const before = [...inner].reverse().find((s) => s <= click);
  if (after === undefined && before === undefined) return undefined;
  const kept: Interval[] = [];
  if (before !== undefined) kept.push([0, before]);
  if (after !== undefined) kept.push([after, span]);
  return kept;
};

/** The piece of `curve` between two parameters, as a new curve (open). */
export const sliceCurve = (curve: Curve, [from, to]: Interval): Curve => {
  if (curve.kind === "arc") {
    return {
      ...curve,
      startAngle: curve.startAngle + from * curve.sweep,
      sweep: Math.min((to - from) * curve.sweep, TAU - 1e-6),
    };
  }
  const span = parameterSpan(curve);
  const at = (p: number): Vec2 => pointAt(curve, p > span + EPS ? p - span : Math.min(p, span));
  const points: Vec2[] = [at(from)];
  for (let k = Math.floor(from) + 1; k < to - EPS; k += 1) {
    points.push(curve.points[k % curve.points.length] as Vec2);
  }
  points.push(at(to));
  return { kind: "path", points, closed: false };
};

/** Trims `curve` at the click; undefined when no cutter crosses it where it would matter. */
export const trimCurve = (
  curve: Curve,
  cutters: readonly Curve[],
  clickPoint: Vec2,
): Curve[] | undefined => {
  const span = parameterSpan(curve);
  const intervals = keptIntervals(
    cutParameters(curve, cutters),
    nearestParameter(curve, clickPoint),
    span,
    isClosed(curve),
  );
  return intervals?.map((interval) => sliceCurve(curve, interval));
};
