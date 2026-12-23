/**
 * A wall that ends on the side of another wall that continues (a T junction, doc 05).
 *
 * Geometry note: the free end is cut along the near face of the host: each face line of the
 * arriving wall is crossed with that face line. The end counts as arriving when it lies between
 * the host's faces (or within the tolerance outside the near one) and its projection falls
 * inside the host's length. The host keeps a gap on that face where the branch arrives, so the
 * plan draws no line across the junction.
 */
import { add2, scale2, sub2, type Vec2 } from "@grafita/core";
import { lineLineHit } from "../intersect/intersect.ts";
import { NODE_TOLERANCE_MM } from "./wall-joins.ts";
import {
  leftNormal,
  unit,
  type Interval,
  type WallAxis,
  type WallCap,
  type WallEnd,
} from "./wall-ends.ts";

export interface Tee {
  readonly cap: WallCap;
  readonly host: WallAxis;
  readonly face: "left" | "right";
  readonly gap: Interval;
}

const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;
const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;

interface HostFrame {
  readonly origin: Vec2;
  readonly dir: Vec2;
  readonly length: number;
}

const frameOf = (host: WallAxis): HostFrame => {
  const v = sub2(host.end, host.start);
  return { origin: host.start, dir: unit(v), length: Math.hypot(v.x, v.y) };
};

/** Which face of the host the end arrives on, or undefined when it does not arrive. */
const arrivalFace = (
  end: WallEnd,
  host: WallAxis,
  frame: HostFrame,
): "left" | "right" | undefined => {
  const along = dot(sub2(end.point, frame.origin), frame.dir);
  if (along <= NODE_TOLERANCE_MM || along >= frame.length - NODE_TOLERANCE_MM) return undefined;
  const other = end.atStart ? end.wall.end : end.wall.start;
  const fromLeft = cross(frame.dir, sub2(other, frame.origin)) > 0;
  const side = cross(frame.dir, sub2(end.point, frame.origin)) * (fromLeft ? 1 : -1);
  const near = fromLeft ? host.left : host.right;
  const far = fromLeft ? host.right : host.left;
  const arrives = side <= near + NODE_TOLERANCE_MM && side >= -far - NODE_TOLERANCE_MM;
  if (!arrives) return undefined;
  return fromLeft ? "left" : "right";
};

const cutAlong = (end: WallEnd, faceStart: Vec2, faceDir: Vec2): WallCap | undefined => {
  const n = leftNormal(end.d);
  const hitOf = (offset: number): Vec2 | undefined => {
    const p = add2(end.point, scale2(n, offset));
    return lineLineHit(p, add2(p, end.d), faceStart, add2(faceStart, faceDir))?.point;
  };
  const cw = hitOf(-end.cwOffset);
  const ccw = hitOf(end.ccwOffset);
  return cw === undefined || ccw === undefined ? undefined : { cw, ccw, joined: true };
};

const teeOn = (end: WallEnd, host: WallAxis): Tee | undefined => {
  const frame = frameOf(host);
  const face = arrivalFace(end, host, frame);
  if (face === undefined) return undefined;
  const offset = face === "left" ? host.left : -host.right;
  const faceStart = add2(frame.origin, scale2(leftNormal(frame.dir), offset));
  const cap = cutAlong(end, faceStart, frame.dir);
  if (cap === undefined) return undefined;
  const a = dot(sub2(cap.cw, frame.origin), frame.dir);
  const b = dot(sub2(cap.ccw, frame.origin), frame.dir);
  return { cap, host, face, gap: { from: Math.min(a, b), to: Math.max(a, b) } };
};

/** The first wall the free end arrives on, as a T. */
export const findTee = (end: WallEnd, walls: readonly WallAxis[]): Tee | undefined => {
  for (const host of walls) {
    if (host.id === end.wall.id) continue;
    const tee = teeOn(end, host);
    if (tee !== undefined) return tee;
  }
  return undefined;
};
