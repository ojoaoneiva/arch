/**
 * Clearances of a piece being placed or moved (M5B.13, design section 7 "Inserir mobiliário"
 * and "Mover"): from each side of the piece's box, straight out to the nearest wall face, a red
 * dimension with the gap. A side close to a face (18 cm) is pulled onto it, so a sofa sits
 * against the wall without typing.
 *
 * The rays run along x and y (the box is axis-aligned), so each hit is one line-crossing test
 * per wall outline edge: where the edge crosses the ray's line, if it is ahead of the box.
 */
import { DEFAULT_TEXT_HEIGHT, type ElementId, type Vec2 } from "@grafita/core";
import { dimensionPrimitives, levelWalls, type DrawingPrimitive, type Rect } from "@grafita/views";
import { PREVIEW_SOURCE, type ToolContext } from "../tool.ts";

/** A side within this distance of a wall face is pulled onto it (design: 18 cm). */
export const CLEARANCE_PULL = 180;
/** Rays look this far for a wall (beyond it there is no room to measure). */
const REACH = 20_000;

type Direction = "left" | "right" | "down" | "up";

const edgesOf = (context: ToolContext, moving: ReadonlySet<ElementId>): (readonly [Vec2, Vec2])[] =>
  [...levelWalls(context.model, context.levelId).values()].flatMap((wall) => {
    if (moving.has(wall.element.id)) return [];
    const ring = wall.shape.outline;
    return ring.map((p, i) => [p, ring[(i + 1) % ring.length] as Vec2] as const);
  });

/** Where the edge crosses the ray's line (y = level when horizontal), along the ray. */
const crossing = (
  [a, b]: readonly [Vec2, Vec2],
  level: number,
  horizontal: boolean,
): number | undefined => {
  const [ra, rb, qa, qb] = horizontal ? [a.y, b.y, a.x, b.x] : [a.x, b.x, a.y, b.y];
  if (ra === rb || level < Math.min(ra, rb) || level > Math.max(ra, rb)) return undefined;
  return qa + ((level - ra) / (rb - ra)) * (qb - qa);
};

/** Distance from `from` along `direction` to the first edge, if any is within reach. */
const rayHit = (
  edges: readonly (readonly [Vec2, Vec2])[],
  from: Vec2,
  direction: Direction,
): number | undefined => {
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "right" || direction === "up" ? 1 : -1;
  const level = horizontal ? from.y : from.x;
  const origin = horizontal ? from.x : from.y;
  const ahead = edges.flatMap((edge) => {
    const q = crossing(edge, level, horizontal);
    const d = q === undefined ? -Infinity : (q - origin) * sign;
    return d >= -1 && d <= REACH ? [Math.max(0, d)] : [];
  });
  return ahead.length === 0 ? undefined : Math.min(...ahead);
};

/** Where each side's ray starts: off-centre, clear of the piece's own size dimensions. */
const starts = (box: Rect): Readonly<Record<Direction, Vec2>> => {
  const x = box.x + box.w * 0.78;
  const y = box.y + box.h * 0.78;
  return {
    left: { x: box.x, y },
    right: { x: box.x + box.w, y },
    down: { x, y: box.y },
    up: { x, y: box.y + box.h },
  };
};

const step = (p: Vec2, direction: Direction, d: number): Vec2 => {
  if (direction === "left") return { x: p.x - d, y: p.y };
  if (direction === "right") return { x: p.x + d, y: p.y };
  return direction === "down" ? { x: p.x, y: p.y - d } : { x: p.x, y: p.y + d };
};

export type Gaps = Partial<Record<Direction, number>>;

/** The gaps around `box`; the walls being moved (`moving`) are not in the way. */
export const gapsAround = (
  context: ToolContext,
  box: Rect,
  moving: ReadonlySet<ElementId> = new Set(),
): Gaps => {
  const edges = edgesOf(context, moving);
  const from = starts(box);
  const gaps: Gaps = {};
  for (const direction of ["left", "right", "down", "up"] as const) {
    const d = rayHit(edges, from[direction], direction);
    if (d !== undefined) gaps[direction] = d;
  }
  return gaps;
};

/** The shift that pulls a side within CLEARANCE_PULL onto its wall (x and y apart). */
export const pullOnto = (gaps: Gaps): Vec2 => {
  const pull = (d: number | undefined): number =>
    d !== undefined && d > 0 && d <= CLEARANCE_PULL ? d : 0;
  const x = pull(gaps.left) > 0 ? -pull(gaps.left) : pull(gaps.right);
  const y = pull(gaps.down) > 0 ? -pull(gaps.down) : pull(gaps.up);
  return { x, y };
};

/** A red dimension for each gap wider than 2 cm. */
export const clearanceDimensions = (
  context: ToolContext,
  box: Rect,
  gaps: Gaps,
): readonly DrawingPrimitive[] => {
  const from = starts(box);
  return (Object.entries(gaps) as [Direction, number][])
    .filter(([, d]) => d > 20)
    .flatMap(([direction, d]) =>
      dimensionPrimitives(
        PREVIEW_SOURCE,
        {
          points: [from[direction], step(from[direction], direction, d)],
          offset: 0,
          textHeight: DEFAULT_TEXT_HEIGHT,
        },
        context.formatLength,
      ),
    );
};
