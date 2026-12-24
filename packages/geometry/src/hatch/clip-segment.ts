/**
 * A segment clipped to a closed boundary (M5B.8, floor patterns). The segment a→b is written as
 * a + t·(b − a), t from 0 to 1. Each boundary edge it crosses gives one t; sorted, they cut the
 * segment into pieces that lie wholly inside or wholly outside. A piece is kept when its middle
 * point is inside (even-odd rule), which also handles holes and concave rooms.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { insidePolygon } from "./hatch.ts";

const crossing = (a: Vec2, b: Vec2, p: Vec2, q: Vec2): number | undefined => {
  const d = { x: b.x - a.x, y: b.y - a.y };
  const e = { x: q.x - p.x, y: q.y - p.y };
  const den = d.x * e.y - d.y * e.x;
  if (Math.abs(den) < 1e-12) return undefined;
  const t = ((p.x - a.x) * e.y - (p.y - a.y) * e.x) / den;
  const u = ((p.x - a.x) * d.y - (p.y - a.y) * d.x) / den;
  return t > 0 && t < 1 && u >= 0 && u <= 1 ? t : undefined;
};

const at = (a: Vec2, b: Vec2, t: number): Vec2 =>
  vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

/** The pieces of a→b inside `polygon`. */
export const clipSegment = (
  polygon: readonly Vec2[],
  a: Vec2,
  b: Vec2,
): (readonly [Vec2, Vec2])[] => {
  if (polygon.length < 3) return [];
  const ts = [0, 1];
  polygon.forEach((p, i) => {
    const t = crossing(a, b, p, polygon[(i + 1) % polygon.length] as Vec2);
    if (t !== undefined) ts.push(t);
  });
  ts.sort((x, y) => x - y);
  const pieces: (readonly [Vec2, Vec2])[] = [];
  for (let i = 0; i + 1 < ts.length; i += 1) {
    const [t0, t1] = [ts[i] as number, ts[i + 1] as number];
    if (t1 - t0 > 1e-9 && insidePolygon(polygon, at(a, b, (t0 + t1) / 2)))
      pieces.push([at(a, b, t0), at(a, b, t1)]);
  }
  return pieces;
};
