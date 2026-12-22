/**
 * Where vertex coordinates are measured from (see line-buffers.ts for the precision reason).
 * The origin stays put while the user pans, so panning only moves the camera and the vertex
 * buffers are rebuilt only when the drawing changes or the view travels far away.
 */
import { vec2, type Vec2 } from "@grafita/core";

/** 1 km: float32 still resolves well under 0.1 mm at this distance from the origin. */
export const REBASE_DISTANCE_MM = 1_000_000;

export const chooseOrigin = (current: Vec2 | undefined, center: Vec2): Vec2 => {
  if (
    current !== undefined &&
    Math.abs(center.x - current.x) < REBASE_DISTANCE_MM &&
    Math.abs(center.y - current.y) < REBASE_DISTANCE_MM
  ) {
    return current;
  }
  return vec2(Math.round(center.x), Math.round(center.y));
};
