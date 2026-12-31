/**
 * Hatch lines inside a closed boundary. The boundary is turned by −angle so the pattern lines
 * become horizontal; each line y = k·spacing (on a fixed grid, so the pattern does not shift
 * when the boundary moves) crosses the edges at x values that, sorted, pair up into inside
 * spans (even-odd rule). The spans are turned back by +angle.
 */
import { vec2, type Vec2 } from "@grafita/core";

/** Safety cap: a tiny spacing over a huge area cannot produce millions of lines. */
export const HATCH_MAX_SEGMENTS = 20_000;

const turn = (p: Vec2, cos: number, sin: number): Vec2 =>
  vec2(p.x * cos - p.y * sin, p.x * sin + p.y * cos);

const crossingsAt = (points: readonly Vec2[], y: number): number[] => {
  const xs: number[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length] as Vec2;
    // Half-open rule: a vertex exactly on the line counts once.
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
  });
  return xs.sort((p, q) => p - q);
};

export const hatchSegments = (
  boundary: readonly Vec2[],
  angle: number,
  spacing: number,
): (readonly [Vec2, Vec2])[] => {
  if (boundary.length < 3 || !(spacing > 0)) return [];
  const local = boundary.map((p) => turn(p, Math.cos(-angle), Math.sin(-angle)));
  const ys = local.map((p) => p.y);
  const first = Math.ceil(Math.min(...ys) / spacing);
  const last = Math.floor(Math.max(...ys) / spacing);
  if (last - first > HATCH_MAX_SEGMENTS) return [];
  const segments: (readonly [Vec2, Vec2])[] = [];
  for (let k = first; k <= last && segments.length < HATCH_MAX_SEGMENTS; k += 1) {
    const y = k * spacing;
    const xs = crossingsAt(local, y);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const a = turn(vec2(xs[i] as number, y), Math.cos(angle), Math.sin(angle));
      const b = turn(vec2(xs[i + 1] as number, y), Math.cos(angle), Math.sin(angle));
      segments.push([a, b]);
    }
  }
  return segments;
};

/** Whether the edge a–b crosses the horizontal line of `p` to its left (half-open, as above). */
const crossesLeft = (a: Vec2, b: Vec2, p: Vec2): boolean =>
  a.y <= p.y !== b.y <= p.y && a.x + ((p.y - a.y) * (b.x - a.x)) / (b.y - a.y) < p.x;

/** Even-odd point-in-polygon test. Sections ask it for every sample: it allocates nothing. */
export const insidePolygon = (polygon: readonly Vec2[], p: Vec2): boolean => {
  let inside = false;
  let a = polygon.at(-1);
  for (const b of polygon) {
    if (a !== undefined && crossesLeft(a, b, p)) inside = !inside;
    a = b;
  }
  return inside;
};

/** Area of a polygon (positive when counter-clockwise), by the shoelace formula. */
export const signedArea = (polygon: readonly Vec2[]): number =>
  polygon.reduce((sum, a, i) => {
    const b = polygon[(i + 1) % polygon.length] as Vec2;
    return sum + (a.x * b.y - b.x * a.y) / 2;
  }, 0);
