/**
 * Which stretch of which wall each room sees (M10.12, ADR-069), and what covers it. It answers
 * for painting: the face a room shows is painted by the room, the rest of the wall's face by the
 * wall itself (the facade).
 *
 * Geometry note: positions along a wall are measured on its axis, from its start. A room's
 * region is a ring whose edges lie on wall faces; an edge parallel to a wall and as far from its
 * axis as its face is belongs to that wall. Where two walls in line share one edge, the edge is
 * split halfway between the end of one and the start of the next.
 */
import {
  ROOM,
  type Element,
  type ElementId,
  type LevelId,
  type Model,
  type RoomProps,
  type Vec2,
} from "@grafita/core";
import { signedArea, type Interval, type Ring } from "@grafita/geometry";
import { roomRegion } from "./room-region.ts";
import { levelWalls, type WallInfo } from "./wall-model.ts";

export type WallSide = "left" | "right";

/** A stretch of a wall's face: `from` and `to` on the axis, `offset` mm to the axis' left. */
export interface FaceStretch {
  readonly wall: WallInfo;
  readonly side: WallSide;
  readonly offset: number;
  readonly from: number;
  readonly to: number;
}

const PARALLEL = 1e-3;
const REACH = 5;

/** A point in the wall's own axes: along it, and to its left. */
const inWall = (w: WallInfo, p: Vec2): { along: number; left: number } => {
  const x = p.x - w.props.start.x;
  const y = p.y - w.props.start.y;
  return { along: x * w.dir.x + y * w.dir.y, left: y * w.dir.x - x * w.dir.y };
};

interface Bordering {
  readonly wall: WallInfo;
  readonly offset: number;
  /** Where the edge starts and ends on the wall's axis. */
  readonly edge: readonly [number, number];
}

const bordering = (walls: Iterable<WallInfo>, a: Vec2, b: Vec2): Bordering[] => {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const out: Bordering[] = [];
  for (const wall of walls) {
    const [p, q] = [inWall(wall, a), inWall(wall, b)];
    if (Math.abs(q.left - p.left) > PARALLEL * length + 0.01) continue;
    const face = p.left > 0 ? wall.left : wall.right;
    if (Math.abs(Math.abs(p.left) - face) > REACH) continue;
    const overlap =
      Math.min(Math.max(p.along, q.along), wall.length) - Math.max(Math.min(p.along, q.along), 0);
    if (overlap > 1) out.push({ wall, offset: p.left, edge: [p.along, q.along] });
  }
  return out;
};

/** How far from the edge's start the wall begins and ends, along the edge. */
const reachOf = ({ wall, edge: [p, q] }: Bordering): Interval =>
  q > p ? { from: -p, to: wall.length - p } : { from: p - wall.length, to: p };

/** The edge shared out among the walls it lies on. */
const shares = (walls: readonly Bordering[], length: number, inward: number): FaceStretch[] => {
  const sorted = walls
    .map((border) => ({ border, reach: reachOf(border) }))
    .sort((m, n) => m.reach.from - n.reach.from);
  return sorted.flatMap(({ border, reach }, i) => {
    const before = sorted[i - 1]?.reach;
    const after = sorted[i + 1]?.reach;
    const from = before === undefined ? 0 : Math.max(0, (before.to + reach.from) / 2);
    const to = after === undefined ? length : Math.min(length, (reach.to + after.from) / 2);
    if (to - from < 1) return [];
    const [p, q] = border.edge;
    const sign = q > p ? 1 : -1;
    const ends = [p + from * sign, p + to * sign];
    // Walking the edge with the room on its left, the room is on the left of a wall that runs
    // the same way, and on the right of one that runs the other way.
    const side = sign * inward > 0 ? "left" : "right";
    const [low, high] = [Math.min(...ends), Math.max(...ends)];
    return [{ wall: border.wall, side, offset: border.offset, from: low, to: high } as const];
  });
};

/** Every wall face a room's region shows, edge after edge. */
const facesOf = (region: Ring, walls: readonly WallInfo[]): FaceStretch[] => {
  const inward = signedArea(region) > 0 ? 1 : -1;
  return region.flatMap((a, i) => {
    const b = region[(i + 1) % region.length] as Vec2;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return length < 1 ? [] : shares(bordering(walls, a, b), length, inward);
  });
};

const cache = new WeakMap<Model, Map<LevelId, ReadonlyMap<ElementId, readonly FaceStretch[]>>>();

/** The wall faces of every room of the level, by room; derived once per model. */
export const levelRoomFaces = (
  model: Model,
  levelId: LevelId,
): ReadonlyMap<ElementId, readonly FaceStretch[]> => {
  const byLevel = cache.get(model) ?? new Map<LevelId, ReadonlyMap<ElementId, FaceStretch[]>>();
  cache.set(model, byLevel);
  const known = byLevel.get(levelId);
  if (known !== undefined) return known;
  const walls = [...levelWalls(model, levelId).values()];
  const faces = new Map<ElementId, FaceStretch[]>();
  for (const e of model.elements.values()) {
    if (e.kind !== ROOM || e.levelId !== levelId) continue;
    const region = roomRegion(model, e);
    if (region !== undefined) faces.set(e.id, facesOf(region, walls));
  }
  byLevel.set(levelId, faces);
  return faces;
};

/** The material a room gives a wall: the wall's own exception, else the one for all walls. */
export const roomWallMaterial = (room: Element, wall: ElementId): string | undefined => {
  const p = room.props as unknown as RoomProps;
  return p.wallMaterials?.[wall] ?? p.wallMaterial;
};

/** The faces of a wall, end to end: the edges of its joined outline that run along its axis. */
export const wallSides = (wall: WallInfo): FaceStretch[] => {
  const { outline } = wall.shape;
  return outline.flatMap((a, i) => {
    const [p, q] = [inWall(wall, a), inWall(wall, outline[(i + 1) % outline.length] as Vec2)];
    if (Math.abs(q.left - p.left) > 0.5 || Math.abs(q.along - p.along) < 1) return [];
    const side = Math.abs(p.left - wall.left) < Math.abs(p.left + wall.right) ? "left" : "right";
    const [from, to] = [Math.min(p.along, q.along), Math.max(p.along, q.along)];
    return [{ wall, side, offset: p.left, from, to } as const];
  });
};

/** The stretches of the wall's face that rooms paint, so the wall's own paint leaves them. */
export const paintedByRooms = (model: Model, wall: WallInfo, side: WallSide): Interval[] => {
  const out: Interval[] = [];
  for (const [id, faces] of levelRoomFaces(model, wall.element.levelId)) {
    const room = model.elements.get(id);
    if (room === undefined || roomWallMaterial(room, wall.element.id) === undefined) continue;
    for (const f of faces)
      if (f.wall.element.id === wall.element.id && f.side === side) out.push(f);
  }
  return out;
};
