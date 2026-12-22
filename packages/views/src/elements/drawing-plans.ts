/** Plan representations of the 2D drawing kinds (polyline, circle, arc). */
import {
  ARC,
  CIRCLE,
  POLYLINE,
  polylineSegments,
  type ArcProps,
  type CircleProps,
  type PolylineProps,
} from "@grafita/core";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { dimensionPlan, hatchPlan, textPlan } from "./annotation-plans.ts";
import { blockInsertPlan } from "./block-plan.ts";
import { imagePlan } from "./image-plan.ts";
import { detailLinePlan } from "./detail-line-plan.ts";
import { arcCurve, circleCurve, curveElement, polylineCurve } from "./element-curves.ts";

export const polylinePlan: PlanRepresentation = {
  kind: POLYLINE,
  draw: (element) =>
    polylineSegments(element.props as unknown as PolylineProps).map(([a, b]) => ({
      kind: "line",
      source: element.id,
      a,
      b,
      style: "detail",
    })),
  toCurve: polylineCurve,
  fromCurve: curveElement(false),
};

export const circlePlan: PlanRepresentation = {
  kind: CIRCLE,
  draw: (element) => {
    const { center, radius } = element.props as unknown as CircleProps;
    return [
      {
        kind: "arc",
        source: element.id,
        center,
        radius,
        startAngle: 0,
        sweep: 2 * Math.PI,
        style: "detail",
      },
    ];
  },
  toCurve: circleCurve,
  fromCurve: curveElement(false),
};

export const arcPlan: PlanRepresentation = {
  kind: ARC,
  draw: (element) => {
    const { center, radius, startAngle, sweep } = element.props as unknown as ArcProps;
    return [
      { kind: "arc", source: element.id, center, radius, startAngle, sweep, style: "detail" },
    ];
  },
  toCurve: arcCurve,
  fromCurve: curveElement(false),
};

/** Every plan representation of the core's 2D kinds, for the composition root. */
export const PLAN_REPRESENTATIONS: readonly PlanRepresentation[] = [
  detailLinePlan,
  polylinePlan,
  circlePlan,
  arcPlan,
  blockInsertPlan,
  imagePlan,
  textPlan,
  dimensionPlan,
  hatchPlan,
];
