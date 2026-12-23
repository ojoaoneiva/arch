/**
 * Drawing kit for technical symbols (M3.9): symbols are written in a local frame, in plan
 * millimetres at 1:50, and placed by a position and a rotation. For a wall symbol the local
 * origin is on the wall face and +x points into the room, so the base always faces the wall.
 */
import type { ElementId, Vec2 } from "@grafita/core";
import type { DrawingPrimitive, FillTone, LineStyle } from "../primitives/primitives.ts";

export interface Placement {
  readonly source: ElementId;
  readonly position: Vec2;
  readonly rotation: number;
}

export interface Kit {
  readonly line: (a: Vec2, b: Vec2, style?: LineStyle) => DrawingPrimitive;
  readonly polygon: (points: readonly Vec2[], style?: LineStyle) => DrawingPrimitive[];
  readonly fill: (points: readonly Vec2[], tone: FillTone) => DrawingPrimitive;
  readonly circle: (center: Vec2, radius: number, style?: LineStyle) => DrawingPrimitive;
  readonly disc: (center: Vec2, radius: number, tone: FillTone) => DrawingPrimitive;
  readonly text: (at: Vec2, text: string, height: number, style?: LineStyle) => DrawingPrimitive;
  /** A local point in plan coordinates. */
  readonly at: (p: Vec2) => Vec2;
}

const DISC_STEPS = 16;

/** A circle as a polygon of DISC_STEPS points, through `at`. */
const ringOf = (at: (p: Vec2) => Vec2, center: Vec2, radius: number): Vec2[] =>
  Array.from({ length: DISC_STEPS }, (_, i) => {
    const t = (2 * Math.PI * i) / DISC_STEPS;
    return at({ x: center.x + radius * Math.cos(t), y: center.y + radius * Math.sin(t) });
  });

/** A kit drawing in `style` (blue or red) at the placement. */
export const kitFor = (place: Placement, style: LineStyle): Kit => {
  const c = Math.cos(place.rotation);
  const s = Math.sin(place.rotation);
  const at = (p: Vec2): Vec2 => ({
    x: place.position.x + p.x * c - p.y * s,
    y: place.position.y + p.x * s + p.y * c,
  });
  const source = place.source;
  const line = (a: Vec2, b: Vec2, st: LineStyle = style): DrawingPrimitive => ({
    kind: "line",
    source,
    a: at(a),
    b: at(b),
    style: st,
  });
  return {
    at,
    line,
    polygon: (points, st = style) =>
      points.map((p, i) => line(p, points[(i + 1) % points.length] ?? p, st)),
    fill: (points, tone) => ({ kind: "fill", source, ring: points.map(at), tone, style }),
    circle: (center, radius, st = style) => ({
      kind: "arc",
      source,
      center: at(center),
      radius,
      startAngle: 0,
      sweep: 2 * Math.PI,
      style: st,
    }),
    disc: (center, radius, tone) => ({
      kind: "fill",
      source,
      ring: ringOf(at, center, radius),
      tone,
      style,
    }),
    text: (p, text, height, st = style) => ({
      kind: "text",
      source,
      position: at(p),
      text,
      height,
      rotation: 0,
      align: "center",
      style: st,
    }),
  };
};

export const v = (x: number, y: number): Vec2 => ({ x, y });
