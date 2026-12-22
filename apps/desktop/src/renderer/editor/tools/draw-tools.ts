/**
 * Drawing tools (M1.1, doc 08 §2.2): line (LI), rectangle (REC), circle (C), arc through three
 * points (A) and regular polygon. Each is a sequence of clicks (points-tool); typed lengths and
 * snaps reach them as points, so none of them knows about the keyboard.
 */
import {
  addDetailLine,
  addPlanElement,
  arcThroughPoints,
  ARC,
  CIRCLE,
  distance2,
  POLYLINE,
  vec2,
  type Vec2,
} from "@grafita/core";
import type { ArcPrimitive } from "@grafita/views";
import { createPointsTool } from "./points-tool.ts";
import { PREVIEW_SOURCE, previewLine, previewPath, type Tool } from "./tool.ts";

export const LINE_HINTS = { start: "hint.lineStart", next: "hint.lineNext" } as const;
export const DRAW_HINTS = {
  rectangleFirst: "hint.rectangleFirst",
  rectangleOpposite: "hint.rectangleOpposite",
  circleCenter: "hint.circleCenter",
  circleRadius: "hint.circleRadius",
  arcStart: "hint.arcStart",
  arcMid: "hint.arcMid",
  arcEnd: "hint.arcEnd",
  polygonCenter: "hint.polygonCenter",
  polygonRadius: "hint.polygonRadius",
} as const;

export const createLineTool = (): Tool =>
  createPointsTool({
    hints: [LINE_HINTS.start, LINE_HINTS.next],
    preview: (_c, [a], cursor) => [previewLine(a as Vec2, cursor)],
    commit: (c, [a, b]) => ({ command: addDetailLine(c.levelId, a as Vec2, b as Vec2) }),
    keep: (points) => points.slice(-1),
  });

const corners = (a: Vec2, c: Vec2): Vec2[] => [a, vec2(c.x, a.y), c, vec2(a.x, c.y)];

export const createRectangleTool = (): Tool =>
  createPointsTool({
    hints: [DRAW_HINTS.rectangleFirst, DRAW_HINTS.rectangleOpposite],
    preview: (_c, [a], cursor) => previewPath(corners(a as Vec2, cursor), true),
    commit: (c, [a, b]) => {
      const first = a as Vec2;
      const opposite = b as Vec2;
      if (first.x === opposite.x || first.y === opposite.y) return {};
      const points = corners(first, opposite);
      return { command: addPlanElement(c.levelId, POLYLINE, { points, closed: true }) };
    },
  });

const previewCircle = (center: Vec2, radius: number): ArcPrimitive => ({
  kind: "arc",
  source: PREVIEW_SOURCE,
  center,
  radius,
  startAngle: 0,
  sweep: 2 * Math.PI,
  style: "detail",
});

export const createCircleTool = (): Tool =>
  createPointsTool({
    hints: [DRAW_HINTS.circleCenter, DRAW_HINTS.circleRadius],
    preview: (_c, [center], cursor) => [
      previewCircle(center as Vec2, distance2(center as Vec2, cursor)),
      previewLine(center as Vec2, cursor),
    ],
    commit: (c, [center, edge]) => ({
      command: addPlanElement(c.levelId, CIRCLE, {
        center,
        radius: distance2(center as Vec2, edge as Vec2),
      }),
    }),
  });

export const createArcTool = (): Tool =>
  createPointsTool({
    hints: [DRAW_HINTS.arcStart, DRAW_HINTS.arcMid, DRAW_HINTS.arcEnd],
    preview: (_c, points, cursor) => {
      const [start, mid] = points as [Vec2, Vec2 | undefined];
      if (mid === undefined) return [previewLine(start, cursor)];
      const arc = arcThroughPoints(start, mid, cursor);
      return arc === undefined
        ? [previewLine(start, cursor)]
        : [{ ...previewCircle(arc.center, arc.radius), ...arc }];
    },
    commit: (c, [start, mid, end]) => {
      const arc = arcThroughPoints(start as Vec2, mid as Vec2, end as Vec2);
      return arc === undefined ? {} : { command: addPlanElement(c.levelId, ARC, arc) };
    },
  });

/** Vertices of a regular polygon whose first vertex is `vertex`, turning counter-clockwise. */
export const polygonVertices = (center: Vec2, vertex: Vec2, sides: number): Vec2[] => {
  const radius = distance2(center, vertex);
  const start = Math.atan2(vertex.y - center.y, vertex.x - center.x);
  return Array.from({ length: sides }, (_, i) => {
    const angle = start + (2 * Math.PI * i) / sides;
    return vec2(center.x + radius * Math.cos(angle), center.y + radius * Math.sin(angle));
  });
};

export const POLYGON_DEFAULT_SIDES = 6;
const MAX_SIDES = 1024;

/** Polygon: center, then a vertex. Typing a whole number first sets the number of sides. */
export const createPolygonTool = (): Tool => {
  let sides = POLYGON_DEFAULT_SIDES;
  const base = createPointsTool({
    hints: [DRAW_HINTS.polygonCenter, DRAW_HINTS.polygonRadius],
    preview: (_c, [center], cursor) =>
      previewPath(polygonVertices(center as Vec2, cursor, sides), true),
    commit: (c, [center, vertex]) => ({
      command: addPlanElement(c.levelId, POLYLINE, {
        points: polygonVertices(center as Vec2, vertex as Vec2, sides),
        closed: true,
      }),
    }),
  });
  return {
    ...base,
    typed: (context, value) => {
      if (base.pointCount() > 0 || !Number.isInteger(value) || value < 3 || value > MAX_SIDES)
        return undefined;
      sides = value;
      return base.start(context);
    },
  };
};
