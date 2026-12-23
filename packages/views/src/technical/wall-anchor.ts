/**
 * Where a wall symbol goes (M3.8): the nearest wall face to the pointer, with the normal that
 * points into the room. The symbol is drawn from the face outwards, so its base touches the wall
 * whatever side it is on. Openings are skipped: an outlet never sits in a doorway.
 *
 * Geometry note: projecting the point on the wall axis gives `along` (how far from the start)
 * and `offset` (how far to the left, negative to the right). The face on that side is at
 * `left` or `-right`; the anchor is the axis point moved to that face.
 */
import type { ElementId, LevelId, Model, Vec2 } from "@grafita/core";
import { levelWalls, wallPoint, type WallInfo } from "../bim/wall-model.ts";

export interface WallAnchor {
  readonly wall: ElementId;
  readonly position: Vec2;
  /** Direction into the room, in radians. */
  readonly rotation: number;
  readonly distance: number;
}

const inOpening = (info: WallInfo, along: number): boolean =>
  info.openings.some(({ span }) => along > span.from && along < span.to);

const anchorOn = (info: WallInfo, point: Vec2): WallAnchor | undefined => {
  const { start } = info.props;
  const rel = { x: point.x - start.x, y: point.y - start.y };
  const along = Math.min(info.length, Math.max(0, rel.x * info.dir.x + rel.y * info.dir.y));
  if (inOpening(info, along)) return undefined;
  const offset = -rel.x * info.dir.y + rel.y * info.dir.x;
  const side = offset >= 0 ? 1 : -1;
  const face = side > 0 ? info.left : -info.right;
  const position = wallPoint(info, along, face);
  const normal = { x: -info.dir.y * side, y: info.dir.x * side };
  return {
    wall: info.element.id,
    position,
    rotation: Math.atan2(normal.y, normal.x),
    distance: Math.hypot(point.x - position.x, point.y - position.y),
  };
};

/** The nearest wall face within `reach` millimetres, or undefined. */
export const anchorOnWall = (
  model: Model,
  levelId: LevelId,
  point: Vec2,
  reach: number,
): WallAnchor | undefined => {
  let best: WallAnchor | undefined;
  for (const info of levelWalls(model, levelId).values()) {
    const anchor = anchorOn(info, point);
    if (anchor === undefined || anchor.distance > reach) continue;
    if (best === undefined || anchor.distance < best.distance) best = anchor;
  }
  return best;
};
