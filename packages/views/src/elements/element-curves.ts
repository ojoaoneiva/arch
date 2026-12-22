/**
 * Plan elements as geometry curves and back, for trim, extend and offset. A two-point open path
 * becomes a detail line when it came from one; anything else becomes a polyline, arc or circle.
 */
import {
  ARC,
  CIRCLE,
  DETAIL_LINE,
  POLYLINE,
  type ArcProps,
  type CircleProps,
  type DetailLineProps,
  type Element,
  type PolylineProps,
} from "@grafita/core";
import type { Curve } from "@grafita/geometry";
import type { CurveElement } from "../plan/plan-registry.ts";

const FULL_TURN = 2 * Math.PI - 1e-6;

export const detailLineCurve = (element: Element): Curve => {
  const { start, end } = element.props as unknown as DetailLineProps;
  return { kind: "path", points: [start, end], closed: false };
};

export const polylineCurve = (element: Element): Curve => {
  const { points, closed } = element.props as unknown as PolylineProps;
  return { kind: "path", points, closed };
};

export const circleCurve = (element: Element): Curve => {
  const { center, radius } = element.props as unknown as CircleProps;
  return { kind: "arc", center, radius, startAngle: 0, sweep: 2 * Math.PI };
};

export const arcCurve = (element: Element): Curve => ({
  kind: "arc",
  ...(element.props as unknown as ArcProps),
});

const pathElement = (curve: Extract<Curve, { kind: "path" }>, asLine: boolean): CurveElement => {
  const [start, end] = curve.points;
  if (asLine && !curve.closed && curve.points.length === 2) {
    return { kind: DETAIL_LINE, props: { start, end } };
  }
  return { kind: POLYLINE, props: { points: curve.points, closed: curve.closed } };
};

const arcElement = (curve: Extract<Curve, { kind: "arc" }>): CurveElement =>
  curve.sweep >= FULL_TURN
    ? { kind: CIRCLE, props: { center: curve.center, radius: curve.radius } }
    : {
        kind: ARC,
        props: {
          center: curve.center,
          radius: curve.radius,
          startAngle: curve.startAngle,
          sweep: curve.sweep,
        },
      };

/** Element body for a curve; `asLine` keeps two-point paths as detail lines. */
export const curveElement =
  (asLine: boolean) =>
  (curve: Curve): CurveElement =>
    curve.kind === "path" ? pathElement(curve, asLine) : arcElement(curve);
