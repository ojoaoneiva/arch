/**
 * The part of a flat figure nothing stands in front of (M10.26). The building in front can have
 * any shape, so the visible region is measured: the figure's box is read in thin rows, and along
 * each row the points where it goes behind something are found by halving. The rows' visible
 * stretches join into the region the figure is cut to. The building's own line runs over that
 * cut, so its small steps do not show.
 */
import { vec2, type Vec2 } from "@grafita/core";
import { joinRings, type Ring } from "@grafita/geometry";

export interface Box {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
}

const ROW = 40;
const MAX_ROWS = 120;
const COLUMNS = 32;
const HALVINGS = 5;
/** Points tried first: most figures are wholly seen or wholly hidden. */
const FIRST = 14;

type Seen = (p: Vec2) => boolean;

export const boxOf = (rings: readonly Ring[]): Box => {
  let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const ring of rings)
    for (const { x, y } of ring) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return { x0, x1, y0, y1 };
};

const crossing = (seen: Seen, y: number, from: number, to: number): number => {
  const start = seen(vec2(from, y));
  let [a, b] = [from, to];
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (a + b) / 2;
    if (seen(vec2(middle, y)) === start) a = middle;
    else b = middle;
  }
  return (a + b) / 2;
};

/** The visible stretches of one row, as pairs of x. */
const stretches = (seen: Seen, y: number, { x0, x1 }: Box): [number, number][] => {
  const out: [number, number][] = [];
  const at = (i: number): number => x0 + ((x1 - x0) * i) / COLUMNS;
  let from = seen(vec2(x0, y)) ? x0 : undefined;
  for (let i = 1; i <= COLUMNS; i += 1) {
    const now = seen(vec2(at(i), y));
    if (now === (from !== undefined)) continue;
    const x = crossing(seen, y, at(i - 1), at(i));
    if (from !== undefined) out.push([from, x]);
    from = now ? x : undefined;
  }
  if (from !== undefined) out.push([from, x1]);
  return out;
};

/** "all", "none", or the visible region as polygons. */
export const visibleRegion = (
  seen: Seen,
  box: Box,
): "all" | "none" | readonly (readonly Ring[])[] => {
  const { x0, x1, y0, y1 } = box;
  const tried = Array.from({ length: FIRST * FIRST }, (_, i) => {
    const [u, v] = [(i % FIRST) + 0.5, Math.floor(i / FIRST) + 0.5];
    return seen(vec2(x0 + ((x1 - x0) * u) / FIRST, y0 + ((y1 - y0) * v) / FIRST));
  });
  if (tried.every(Boolean)) return "all";
  if (!tried.some(Boolean)) return "none";
  const rows = Math.min(MAX_ROWS, Math.max(1, Math.ceil((y1 - y0) / ROW)));
  const height = (y1 - y0) / rows;
  const rects = Array.from({ length: rows }, (_, i) => {
    const low = y0 + i * height;
    return stretches(seen, low + height / 2, box).map(([a, b]): Ring => [
      vec2(a, low),
      vec2(b, low),
      vec2(b, low + height),
      vec2(a, low + height),
    ]);
  });
  return joinRings(rects.flat());
};
