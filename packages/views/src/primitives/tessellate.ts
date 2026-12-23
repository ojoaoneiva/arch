/**
 * Straight pieces of a primitive, for consumers that only draw or measure segments (the GPU
 * renderer, picking, snapping). An arc becomes chords: with 96 chords per full turn the chord
 * sits at most r·(1 − cos(π/96)) ≈ 0.05% of the radius inside the true arc (2.7 mm at r = 5 m).
 * Text has no segments (it is drawn by the text layer).
 */
import { vec2, type Vec2 } from "@grafita/core";
import type { ArcPrimitive, DrawingPrimitive } from "./primitives.ts";

const CHORDS_PER_TURN = 96;

export const arcPoints = (arc: ArcPrimitive): readonly Vec2[] => {
  const steps = Math.max(2, Math.ceil((arc.sweep / (2 * Math.PI)) * CHORDS_PER_TURN));
  const points: Vec2[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const angle = arc.startAngle + (arc.sweep * i) / steps;
    points.push(
      vec2(
        arc.center.x + arc.radius * Math.cos(angle),
        arc.center.y + arc.radius * Math.sin(angle),
      ),
    );
  }
  return points;
};

export type Segment = readonly [Vec2, Vec2];

export const segmentsOf = (primitive: DrawingPrimitive): readonly Segment[] => {
  if (primitive.kind === "text" || primitive.kind === "fill" || primitive.style === "axis") {
    return [];
  }
  if (primitive.kind === "line") return [[primitive.a, primitive.b]];
  const points = arcPoints(primitive);
  const segments: Segment[] = [];
  for (let i = 1; i < points.length; i += 1) {
    segments.push([points[i - 1] as Vec2, points[i] as Vec2]);
  }
  return segments;
};

/** Number of segments a primitive contributes (sizes GPU buffers without building them). */
export const segmentCount = (primitive: DrawingPrimitive): number => {
  if (primitive.kind === "text" || primitive.kind === "fill" || primitive.style === "axis")
    return 0;
  if (primitive.kind === "line") return 1;
  return Math.max(2, Math.ceil((primitive.sweep / (2 * Math.PI)) * CHORDS_PER_TURN));
};
