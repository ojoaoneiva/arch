/**
 * Footprint of an imported object (ADR-036): the convex hull of its vertices seen from above,
 * by Andrew's monotone chain. Sort the points by x, then walk them once left to right for the
 * lower chain and once right to left for the upper one, dropping every point that would make a
 * clockwise turn. What remains is the hull, counter-clockwise. Concave outlines are an open
 * point (the hull is the documented fallback shape).
 */
interface Pt {
  readonly x: number;
  readonly y: number;
}

const cross = (o: Pt, a: Pt, b: Pt): number =>
  (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

const chain = (points: readonly Pt[]): Pt[] => {
  const out: Pt[] = [];
  for (const p of points) {
    while (out.length >= 2 && cross(out[out.length - 2] as Pt, out[out.length - 1] as Pt, p) <= 0)
      out.pop();
    out.push(p);
  }
  out.pop();
  return out;
};

export const convexHull = (points: readonly Pt[]): Pt[] => {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  return [...chain(sorted), ...chain(sorted.reverse())];
};

/** Hulls with more points than `max` keep every n-th one (still convex, slightly smaller). */
export const simplifiedHull = (points: readonly Pt[], max: number): Pt[] => {
  const hull = convexHull(points);
  if (hull.length <= max) return hull;
  const step = Math.ceil(hull.length / max);
  return hull.filter((_, i) => i % step === 0);
};
