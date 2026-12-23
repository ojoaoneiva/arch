/**
 * The wall in plan (M2.2, doc 08): the cut is filled dark; its faces are drawn except where
 * another wall arrives (a T) or an opening passes; free ends close with their cap; jambs close
 * each opening; thin lines separate the layers of the wall type.
 */
import { WALL, type Element, type ElementId, type Vec2 } from "@grafita/core";
import { clipBand, type Interval } from "@grafita/geometry";
import type { DrawingPrimitive, LineStyle } from "../primitives/primitives.ts";
import type { PlanRepresentation } from "../plan/plan-registry.ts";
import { solidSpans, wallInfo, wallPoint, type WallInfo } from "./wall-model.ts";

const line = (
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

/** `range` without the `holes`, as kept stretches. */
export const subtract = (range: Interval, holes: readonly Interval[]): Interval[] => {
  let kept: Interval[] = [range];
  for (const hole of holes) {
    kept = kept.flatMap((part) => {
      if (hole.to <= part.from || hole.from >= part.to) return [part];
      const pieces: Interval[] = [];
      if (hole.from > part.from) pieces.push({ from: part.from, to: hole.from });
      if (hole.to < part.to) pieces.push({ from: hole.to, to: part.to });
      return pieces;
    });
  }
  return kept;
};

const along = (info: WallInfo, p: Vec2): number =>
  (p.x - info.props.start.x) * info.dir.x + (p.y - info.props.start.y) * info.dir.y;

/** A face between two cap points, cut where `holes` pass. */
const faceLines = (
  info: WallInfo,
  a: Vec2,
  b: Vec2,
  holes: readonly Interval[],
): DrawingPrimitive[] => {
  const ta = along(info, a);
  const tb = along(info, b);
  if (tb - ta < 1e-6) return [];
  const at = (t: number): Vec2 => ({
    x: a.x + ((b.x - a.x) * (t - ta)) / (tb - ta),
    y: a.y + ((b.y - a.y) * (t - ta)) / (tb - ta),
  });
  return subtract({ from: ta, to: tb }, holes).map((part) =>
    line(info.element.id, at(part.from), at(part.to)),
  );
};

const capLines = (info: WallInfo, cap: readonly Vec2[]): DrawingPrimitive[] =>
  cap.slice(1).map((p, i) => line(info.element.id, cap[i] as Vec2, p));

const first = (points: readonly Vec2[]): Vec2 => points[0] as Vec2;
const last = (points: readonly Vec2[]): Vec2 => points[points.length - 1] as Vec2;

const outlineLines = (info: WallInfo): DrawingPrimitive[] => {
  const { shape } = info;
  const spans = info.openings.map((o) => o.span);
  const lines = [
    ...faceLines(info, last(shape.startCap), first(shape.endCap), [...spans, ...shape.leftGaps]),
    ...faceLines(info, first(shape.startCap), last(shape.endCap), [...spans, ...shape.rightGaps]),
  ];
  if (!shape.startJoined) lines.push(...capLines(info, shape.startCap));
  if (!shape.endJoined) lines.push(...capLines(info, shape.endCap));
  for (const { span } of info.openings) {
    for (const t of [span.from, span.to]) {
      lines.push(
        line(info.element.id, wallPoint(info, t, -info.right), wallPoint(info, t, info.left)),
      );
    }
  }
  return lines;
};

/** Thin lines between the layers, from the start cap to the end cap. */
const layerLines = (info: WallInfo): DrawingPrimitive[] => {
  const { shape } = info;
  const sl = last(shape.startCap);
  const sr = first(shape.startCap);
  const el = first(shape.endCap);
  const er = last(shape.endCap);
  const lerp = (a: Vec2, b: Vec2, f: number): Vec2 => ({
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
  });
  const out: DrawingPrimitive[] = [];
  let depth = 0;
  for (const layer of info.layers.slice(0, -1)) {
    depth += layer.thickness;
    const f = depth / info.thickness;
    const a = lerp(sl, sr, f);
    const b = lerp(el, er, f);
    for (const piece of faceLines(
      info,
      a,
      b,
      info.openings.map((o) => o.span),
    )) {
      out.push({ ...piece, style: "hatch" });
    }
  }
  return out;
};

const fills = (info: WallInfo): DrawingPrimitive[] =>
  solidSpans(info).flatMap((span) => {
    const ring = clipBand(info.shape.outline, {
      origin: info.props.start,
      dir: info.dir,
      from: span.from,
      to: span.to,
    });
    if (ring.length < 3) return [];
    const fill: DrawingPrimitive = {
      kind: "fill",
      source: info.element.id,
      ring,
      tone: "cut",
      style: "detail",
    };
    return [fill];
  });

export const drawWall = (info: WallInfo): readonly DrawingPrimitive[] => [
  ...fills(info),
  ...layerLines(info),
  ...outlineLines(info),
  // The axis, invisible, so snapping finds the wall's centre line and its ends.
  line(info.element.id, info.props.start, info.props.end, "axis"),
];

export const wallPlan: PlanRepresentation = {
  kind: WALL,
  draw: (element: Element, scope) => {
    const info = wallInfo(scope.model, element);
    return info === undefined ? [] : drawWall(info);
  },
};
