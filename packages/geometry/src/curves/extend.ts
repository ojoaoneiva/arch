/**
 * Extend: lengthen the end of an open path nearest the click until it meets a boundary curve.
 * The end segment a→b is the ray b + t·(b − a), t > 0; the nearest crossing wins.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { lineCircleParameters, lineLineHit, onArcSweep } from "../intersect/intersect.ts";
import { isClosed, segmentsOfPath, type Curve, type PathCurve } from "./curve.ts";

const EPS = 1e-9;

/** Smallest ray parameter t > 0 (in units of |b − a|) where the ray from b meets `boundary`. */
const rayHit = (a: Vec2, b: Vec2, boundary: Curve): number | undefined => {
  const ahead = vec2(2 * b.x - a.x, 2 * b.y - a.y);
  const candidates =
    boundary.kind === "path"
      ? segmentsOfPath(boundary).flatMap(([c, d]) => {
          const hit = lineLineHit(b, ahead, c, d);
          return hit !== undefined && hit.u >= -EPS && hit.u <= 1 + EPS ? [hit.t] : [];
        })
      : lineCircleParameters(b, ahead, boundary.center, boundary.radius).filter((t) => {
          const p = vec2(b.x + t * (b.x - a.x), b.y + t * (b.y - a.y));
          return (
            isClosed(boundary) ||
            onArcSweep(boundary.center, boundary.startAngle, boundary.sweep, p)
          );
        });
  const ahead0 = candidates.filter((t) => t > 1e-7);
  return ahead0.length === 0 ? undefined : Math.min(...ahead0);
};

/** The path with its end nearest `click` extended to the closest boundary, or undefined. */
export const extendPath = (
  path: PathCurve,
  boundaries: readonly Curve[],
  click: Vec2,
): PathCurve | undefined => {
  if (path.closed || path.points.length < 2) return undefined;
  const first = path.points[0] as Vec2;
  const last = path.points.at(-1) as Vec2;
  const atEnd =
    Math.hypot(click.x - last.x, click.y - last.y) <=
    Math.hypot(click.x - first.x, click.y - first.y);
  const [a, b] = atEnd ? [path.points.at(-2) as Vec2, last] : [path.points[1] as Vec2, first];
  const hits = boundaries.map((boundary) => rayHit(a, b, boundary)).filter((t) => t !== undefined);
  if (hits.length === 0) return undefined;
  const t = Math.min(...hits);
  const moved = vec2(b.x + t * (b.x - a.x), b.y + t * (b.y - a.y));
  const points = atEnd ? [...path.points.slice(0, -1), moved] : [moved, ...path.points.slice(1)];
  return { ...path, points };
};
