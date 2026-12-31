/**
 * The pieces of a segment that polygons do not cover (M10.32). Same idea as clip-segment: every
 * polygon edge the segment crosses cuts it, and a piece is kept when its middle is outside all
 * of them. A polygon is an outline followed by its holes; a point in a hole is outside.
 */
import { vec2, type Vec2 } from "@grafita/core";
import type { Ring } from "../polygon/polygon.ts";
import { insidePolygon } from "./hatch.ts";

export type Cover = readonly (readonly Ring[])[];

const overlaps = (ring: Ring, a: Vec2, b: Vec2): boolean => {
  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of ring) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    low = Math.min(low, p.y);
    high = Math.max(high, p.y);
  }
  return (
    Math.max(a.x, b.x) >= left &&
    Math.min(a.x, b.x) <= right &&
    Math.max(a.y, b.y) >= low &&
    Math.min(a.y, b.y) <= high
  );
};

/** Where, from 0 to 1 along a → b, the segment crosses the ring's edges. */
const crossings = (ring: Ring, a: Vec2, b: Vec2): number[] => {
  const d = { x: b.x - a.x, y: b.y - a.y };
  const out: number[] = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length] as Vec2;
    const e = { x: q.x - p.x, y: q.y - p.y };
    const den = d.x * e.y - d.y * e.x;
    if (Math.abs(den) < 1e-9) return;
    const t = ((p.x - a.x) * e.y - (p.y - a.y) * e.x) / den;
    const u = ((p.x - a.x) * d.y - (p.y - a.y) * d.x) / den;
    if (t > 0 && t < 1 && u >= 0 && u <= 1) out.push(t);
  });
  return out;
};

const contains = (polygon: readonly Ring[], p: Vec2): boolean => {
  const [outline = [], ...holes] = polygon;
  return insidePolygon(outline, p) && !holes.some((hole) => insidePolygon(hole, p));
};

export const outsideCover = (a: Vec2, b: Vec2, cover: Cover): (readonly [Vec2, Vec2])[] => {
  const near = cover.filter(([outline = []]) => overlaps(outline, a, b));
  if (near.length === 0) return [[a, b]];
  const cuts = [0, ...near.flat().flatMap((ring) => crossings(ring, a, b)), 1];
  cuts.sort((x, y) => x - y);
  const at = (t: number): Vec2 => vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  const kept: (readonly [Vec2, Vec2])[] = [];
  for (let i = 0; i + 1 < cuts.length; i += 1) {
    const [from, to] = [cuts[i] as number, cuts[i + 1] as number];
    if (to - from < 1e-9 || near.some((polygon) => contains(polygon, at((from + to) / 2))))
      continue;
    kept.push([at(from), at(to)]);
  }
  return kept;
};
