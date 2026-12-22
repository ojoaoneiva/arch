/**
 * Offset of open or closed polylines by a signed distance (positive = left of the direction of
 * travel). Each segment moves along its normal; neighbouring offset segments are joined where
 * their lines meet (a mitre). Parallel neighbours keep the shared point moved along the normal.
 * Self-intersections of very tight offsets are not cleaned up (Clipper2 comes with booleans).
 */
import { vec2, type Vec2 } from "@grafita/core";
import { lineLineHit } from "../intersect/intersect.ts";

const normalLeft = (a: Vec2, b: Vec2): Vec2 => {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return vec2(-(b.y - a.y) / length, (b.x - a.x) / length);
};

type Segment = readonly [Vec2, Vec2];

const shifted = (a: Vec2, b: Vec2, distance: number): Segment => {
  const n = normalLeft(a, b);
  return [
    vec2(a.x + n.x * distance, a.y + n.y * distance),
    vec2(b.x + n.x * distance, b.y + n.y * distance),
  ];
};

const join = (first: Segment, second: Segment): Vec2 =>
  lineLineHit(first[0], first[1], second[0], second[1])?.point ?? first[1];

export const offsetPolyline = (
  points: readonly Vec2[],
  closed: boolean,
  distance: number,
): readonly Vec2[] => {
  const count = points.length;
  const segments: Segment[] = [];
  const last = closed ? count : count - 1;
  for (let i = 0; i < last; i += 1) {
    segments.push(shifted(points[i] as Vec2, points[(i + 1) % count] as Vec2, distance));
  }
  if (!closed) {
    const inner = segments.slice(1).map((segment, i) => join(segments[i] as Segment, segment));
    return [(segments[0] as Segment)[0], ...inner, (segments.at(-1) as Segment)[1]];
  }
  return segments.map((segment, i) =>
    join(segments[(i - 1 + segments.length) % segments.length] as Segment, segment),
  );
};
