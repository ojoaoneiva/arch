/**
 * Floor patterns in plan (M5B.8): the joints of the floor's boards or tiles, clipped to the
 * room. Tiles are two sets of parallel lines, `size` apart, on a fixed grid so the pattern does
 * not shift when a wall moves.
 *
 * Herringbone ("espinha de peixe"): boards of `length` × `width` laid in a staircase. In a frame
 * turned 45°, with the width as the unit, board i lies flat at (i, i) and the next stands up at
 * (i, i + 1); these strips repeat every (L, −L), where L = length / width. Turned back, the
 * boards meet at right angles and read as the classic zigzag.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { clipSegment, hatchSegments, HATCH_MAX_SEGMENTS } from "@grafita/geometry";
import type { FloorPattern } from "./finish-materials.ts";

type Segment = readonly [Vec2, Vec2];

const TURN = Math.PI / 4;
const [COS, SIN] = [Math.cos(TURN), Math.sin(TURN)];
const toPlan = (p: Vec2): Vec2 => vec2(p.x * COS - p.y * SIN, p.x * SIN + p.y * COS);
const toPattern = (p: Vec2): Vec2 => vec2(p.x * COS + p.y * SIN, -p.x * SIN + p.y * COS);

const rectEdges = (x: number, y: number, w: number, h: number): Segment[] => {
  const [a, b, c, d] = [vec2(x, y), vec2(x + w, y), vec2(x + w, y + h), vec2(x, y + h)];
  return [
    [a, b],
    [b, c],
    [c, d],
    [d, a],
  ];
};

interface Bounds {
  readonly min: Vec2;
  readonly max: Vec2;
}

const boundsOf = (points: readonly Vec2[]): Bounds => ({
  min: vec2(Math.min(...points.map((p) => p.x)), Math.min(...points.map((p) => p.y))),
  max: vec2(Math.max(...points.map((p) => p.x)), Math.max(...points.map((p) => p.y))),
});

/** Boards of one strip family, in pattern units, that can touch `b` (also in pattern units). */
const boards = (b: Bounds, ratio: number): Segment[] => {
  const out: Segment[] = [];
  // Board i of strip s starts at (i + s·L, i − s·L). Solve for the i and s that reach b.
  const sMin = Math.floor((b.min.x - b.max.y) / (2 * ratio)) - 1;
  const sMax = Math.ceil((b.max.x - b.min.y) / (2 * ratio)) + 1;
  for (let s = sMin; s <= sMax && out.length < HATCH_MAX_SEGMENTS; s += 1) {
    const iMin = Math.floor(Math.max(b.min.x - s * ratio, b.min.y + s * ratio)) - ratio - 1;
    const iMax = Math.ceil(Math.min(b.max.x - s * ratio, b.max.y + s * ratio)) + 1;
    for (let i = iMin; i <= iMax; i += 1) {
      const [x, y] = [i + s * ratio, i - s * ratio];
      out.push(...rectEdges(x, y, ratio, 1), ...rectEdges(x, y + 1, 1, ratio));
    }
  }
  return out;
};

const herringbone = (region: readonly Vec2[], width: number, length: number): Segment[] => {
  const ratio = Math.max(1, Math.round(length / width));
  const local = region.map((p) => {
    const q = toPattern(p);
    return vec2(q.x / width, q.y / width);
  });
  const plan = (p: Vec2): Vec2 => toPlan(vec2(p.x * width, p.y * width));
  return boards(boundsOf(local), ratio).flatMap(([a, b]) => clipSegment(region, plan(a), plan(b)));
};

const joints = (region: readonly Vec2[], pattern: FloorPattern): Segment[] => {
  if (pattern.kind === "tile")
    return [
      ...hatchSegments(region, 0, pattern.size),
      ...hatchSegments(region, Math.PI / 2, pattern.size),
    ];
  if (pattern.kind === "herringbone") return herringbone(region, pattern.width, pattern.length);
  return [];
};

/**
 * The joints of `pattern` inside `region`, the grid starting at `origin`: the region is moved so
 * the origin falls on (0, 0), where the grid starts, and the joints are moved back.
 */
export const floorPattern = (
  region: readonly Vec2[],
  pattern: FloorPattern,
  origin: Vec2 = { x: 0, y: 0 },
): Segment[] => {
  const local = region.map((p) => vec2(p.x - origin.x, p.y - origin.y));
  const back = (p: Vec2): Vec2 => vec2(p.x + origin.x, p.y + origin.y);
  return joints(local, pattern).map(([a, b]) => [back(a), back(b)]);
};
