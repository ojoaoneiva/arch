/**
 * What a section cuts (M3.1): each triangle crossing the cutting plane (t = 0) leaves one
 * segment; the segments of a closed solid chain into closed rings, filled dark as cut.
 */
import type { Vec2 } from "@grafita/core";
import { atDepth, type Point3 } from "./section-frame.ts";

export type Segment = readonly [Vec2, Vec2];

/** The segment where a triangle crosses t = 0, or undefined. */
export const cutTriangle = (tri: readonly [Point3, Point3, Point3]): Segment | undefined => {
  const points: Vec2[] = [];
  for (let i = 0; i < 3; i += 1) {
    const p = tri[i] as Point3;
    const q = tri[(i + 1) % 3] as Point3;
    if ((p.t < 0 && q.t >= 0) || (p.t >= 0 && q.t < 0)) {
      const c = atDepth(p, q, 0);
      points.push({ x: c.s, y: c.z });
    }
  }
  const [a, b] = points;
  if (a === undefined || b === undefined) return undefined;
  return Math.hypot(a.x - b.x, a.y - b.y) < 1e-6 ? undefined : [a, b];
};

const key = (p: Vec2): string => `${String(Math.round(p.x * 2))},${String(Math.round(p.y * 2))}`;

/** Closed rings from unordered segments sharing end points (0.5 mm tolerance). */
export const chainRings = (segments: readonly Segment[]): Vec2[][] => {
  const byPoint = new Map<string, number[]>();
  segments.forEach(([a, b], i) => {
    for (const p of [a, b]) byPoint.set(key(p), [...(byPoint.get(key(p)) ?? []), i]);
  });
  const used = new Set<number>();
  const rings: Vec2[][] = [];
  segments.forEach(([start, next], first) => {
    if (used.has(first)) return;
    used.add(first);
    const ring: Vec2[] = [start];
    let current = next;
    for (;;) {
      ring.push(current);
      const candidates = byPoint.get(key(current)) ?? [];
      const step = candidates.find((i) => !used.has(i));
      if (step === undefined) break;
      used.add(step);
      const [a, b] = segments[step] as Segment;
      current = key(a) === key(current) ? b : a;
    }
    if (ring.length >= 4 && key(ring[0] as Vec2) === key(current)) rings.push(ring.slice(0, -1));
  });
  return rings;
};
