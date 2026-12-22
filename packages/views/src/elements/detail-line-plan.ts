/** A detail line draws as one line primitive. */
import { DETAIL_LINE, type DetailLineProps } from "@grafita/core";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { curveElement, detailLineCurve } from "./element-curves.ts";

export const detailLinePlan: PlanRepresentation = {
  kind: DETAIL_LINE,
  draw: (element) => {
    const { start, end } = element.props as unknown as DetailLineProps;
    return [{ kind: "line", source: element.id, a: start, b: end, style: "detail" }];
  },
  toCurve: detailLineCurve,
  fromCurve: curveElement(true),
};
