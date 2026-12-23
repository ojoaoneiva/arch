/**
 * Paper drawing helpers (M3.5): sheets are drawn in paper millimetres, origin at the sheet's
 * lower left corner, y up (like PDF). `source` tags what a click on the sheet selects.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive, LineStyle, TextAlign } from "../primitives/primitives.ts";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export const paperLine = (
  source: ElementId,
  a: Vec2,
  b: Vec2,
  style: LineStyle = "detail",
): DrawingPrimitive => ({
  kind: "line",
  source,
  a,
  b,
  style,
});

export const paperRect = (
  source: ElementId,
  r: Rect,
  style: LineStyle = "detail",
): DrawingPrimitive[] => {
  const p = [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x + r.w, y: r.y + r.h },
    { x: r.x, y: r.y + r.h },
  ];
  return p.map((a, i) => paperLine(source, a, p[(i + 1) % 4] as Vec2, style));
};

export const paperText =
  (source: ElementId) =>
  (
    at: Vec2,
    text: string,
    height: number,
    options: { readonly align?: TextAlign; readonly style?: LineStyle } = {},
  ): DrawingPrimitive => ({
    kind: "text",
    source,
    position: at,
    text,
    height,
    rotation: 0,
    align: options.align ?? "left",
    style: options.style ?? "detail",
  });

/** Bounding box of drawn primitives, or undefined when nothing is drawn. */
export const boundsOf = (primitives: readonly DrawingPrimitive[]): Rect | undefined => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (p: Vec2): void => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  };
  for (const p of primitives) {
    if (p.kind === "line") [p.a, p.b].forEach(add);
    else if (p.kind === "fill") p.ring.forEach(add);
    else if (p.kind === "arc")
      [
        { x: p.center.x - p.radius, y: p.center.y - p.radius },
        { x: p.center.x + p.radius, y: p.center.y + p.radius },
      ].forEach(add);
    else add(p.position);
  }
  return minX === Infinity ? undefined : { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
};
