/**
 * Wall ends as seen from the node they touch (doc 05). Looking from the node along the wall
 * gives the "outgoing direction" d; the wall's faces are then the offset line on the
 * counter-clockwise side of d (its left) and the one on the clockwise side (its right).
 */
import { add2, scale2, sub2, vec2, type Vec2 } from "@grafita/core";

export interface WallAxis {
  readonly id: string;
  readonly start: Vec2;
  readonly end: Vec2;
  /** Distance from the axis to the left face (looking from start to end); may be zero. */
  readonly left: number;
  /** Distance from the axis to the right face. */
  readonly right: number;
}

/** A stretch along the axis, in millimetres from the wall's start. */
export interface Interval {
  readonly from: number;
  readonly to: number;
}

export interface WallEnd {
  readonly wall: WallAxis;
  readonly atStart: boolean;
  readonly point: Vec2;
  /** Unit outgoing direction. */
  readonly d: Vec2;
  readonly ccwOffset: number;
  readonly cwOffset: number;
}

/** The end's outline, from its clockwise face through `mid` to its counter-clockwise face. */
export interface WallCap {
  readonly cw: Vec2;
  readonly ccw: Vec2;
  readonly mid?: Vec2 | undefined;
  /** Shared with other walls: not drawn as an edge. */
  readonly joined: boolean;
}

export const unit = (v: Vec2): Vec2 => scale2(v, 1 / Math.hypot(v.x, v.y));
export const leftNormal = (d: Vec2): Vec2 => vec2(-d.y, d.x);

export const wallEnds = (wall: WallAxis): readonly [WallEnd, WallEnd] => {
  const dir = unit(sub2(wall.end, wall.start));
  const at = (atStart: boolean): WallEnd => ({
    wall,
    atStart,
    point: atStart ? wall.start : wall.end,
    d: atStart ? dir : scale2(dir, -1),
    // Seen from the end, the wall's left face is on the clockwise side.
    ccwOffset: atStart ? wall.left : wall.right,
    cwOffset: atStart ? wall.right : wall.left,
  });
  return [at(true), at(false)];
};

/** A plain square end. */
export const squareCap = (end: WallEnd): WallCap => {
  const n = leftNormal(end.d);
  return {
    cw: sub2(end.point, scale2(n, end.cwOffset)),
    ccw: add2(end.point, scale2(n, end.ccwOffset)),
    joined: false,
  };
};
