/**
 * The shape of every wall of a level (M2.2, doc 05): free ends are square, ends that meet at a
 * node are joined, ends that land on another wall form a T. See wall-joins.ts and wall-tee.ts.
 */
import type { Vec2 } from "@grafita/core";
import { joinNode, nodeKey } from "./wall-joins.ts";
import { findTee } from "./wall-tee.ts";
import {
  squareCap,
  wallEnds,
  type Interval,
  type WallAxis,
  type WallCap,
  type WallEnd,
} from "./wall-ends.ts";

export interface WallShape {
  readonly id: string;
  /** Start cap from the right face to the left face. */
  readonly startCap: readonly Vec2[];
  /** End cap from the left face to the right face. */
  readonly endCap: readonly Vec2[];
  /** Closed outline: the start cap followed by the end cap. */
  readonly outline: readonly Vec2[];
  readonly startJoined: boolean;
  readonly endJoined: boolean;
  /** Where other walls arrive on each face: those stretches are not drawn. */
  readonly leftGaps: readonly Interval[];
  readonly rightGaps: readonly Interval[];
}

const capPoints = (cap: WallCap): readonly Vec2[] =>
  cap.mid === undefined ? [cap.cw, cap.ccw] : [cap.cw, cap.mid, cap.ccw];

const groupByNode = (ends: readonly WallEnd[]): Map<string, WallEnd[]> => {
  const nodes = new Map<string, WallEnd[]>();
  for (const end of ends) {
    const key = nodeKey(end.point);
    const list = nodes.get(key);
    if (list === undefined) nodes.set(key, [end]);
    else list.push(end);
  }
  return nodes;
};

interface Gaps {
  readonly left: Interval[];
  readonly right: Interval[];
}

const capsOf = (walls: readonly WallAxis[], gaps: Map<string, Gaps>): Map<WallEnd, WallCap> => {
  const caps = new Map<WallEnd, WallCap>();
  for (const ends of groupByNode(walls.flatMap((wall) => wallEnds(wall))).values()) {
    if (ends.length > 1) {
      for (const [end, cap] of joinNode(ends)) caps.set(end, cap);
      continue;
    }
    const end = ends[0] as WallEnd;
    const tee = findTee(end, walls);
    caps.set(end, tee?.cap ?? squareCap(end));
    if (tee !== undefined) gaps.get(tee.host.id)?.[tee.face].push(tee.gap);
  }
  return caps;
};

/** Shapes of `walls` keyed by id. Walls must have a non-zero axis. */
export const layoutWalls = (walls: readonly WallAxis[]): ReadonlyMap<string, WallShape> => {
  const gaps = new Map<string, Gaps>(walls.map((wall) => [wall.id, { left: [], right: [] }]));
  const caps = capsOf(walls, gaps);
  const endCaps = new Map<string, WallCap[]>();
  for (const [end, cap] of caps) {
    const pair = endCaps.get(end.wall.id) ?? [];
    pair[end.atStart ? 0 : 1] = cap;
    endCaps.set(end.wall.id, pair);
  }
  return new Map(
    walls.map((wall) => {
      const [start, end] = endCaps.get(wall.id) as [WallCap, WallCap];
      const startCap = capPoints(start);
      const endCap = capPoints(end);
      const own = gaps.get(wall.id) as Gaps;
      const shape: WallShape = {
        id: wall.id,
        startCap,
        endCap,
        outline: [...startCap, ...endCap],
        startJoined: start.joined,
        endJoined: end.joined,
        leftGaps: own.left,
        rightGaps: own.right,
      };
      return [wall.id, shape] as const;
    }),
  );
};
