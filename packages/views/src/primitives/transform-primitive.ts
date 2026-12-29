/**
 * Applies a similarity transform (move, rotate, uniform scale, mirror) to drawn primitives, for
 * tool previews. The model is transformed by its element definitions; this mirrors that on the
 * already-derived drawing so a preview costs no derivation.
 *
 * An arc keeps its sweep: its end points map to end points. A mirror reverses the turning
 * direction, so the image of the old end becomes the new counter-clockwise start.
 */
import {
  applyAffine,
  lengthFactor,
  mirrors,
  vec2,
  type Affine2,
  type ElementId,
  type Vec2,
} from "@grafita/core";
import type { ArcPrimitive, DrawingPrimitive, FillPrimitive } from "./primitives.ts";

const angleOf = (from: Vec2, to: Vec2): number => Math.atan2(to.y - from.y, to.x - from.x);

const at = (p: ArcPrimitive, angle: number): Vec2 =>
  vec2(p.center.x + p.radius * Math.cos(angle), p.center.y + p.radius * Math.sin(angle));

const transformArc = (p: ArcPrimitive, m: Affine2): ArcPrimitive => {
  const center = applyAffine(m, p.center);
  const startPoint = mirrors(m) ? at(p, p.startAngle + p.sweep) : at(p, p.startAngle);
  return {
    ...p,
    center,
    radius: p.radius * lengthFactor(m),
    startAngle: angleOf(center, applyAffine(m, startPoint)),
  };
};

const transformFill = (p: FillPrimitive, m: Affine2): FillPrimitive => {
  const moved = { ...p, ring: p.ring.map((q) => applyAffine(m, q)) };
  if (p.holes === undefined) return moved;
  return { ...moved, holes: p.holes.map((hole) => hole.map((q) => applyAffine(m, q))) };
};

export const transformPrimitive = (p: DrawingPrimitive, m: Affine2): DrawingPrimitive => {
  switch (p.kind) {
    case "line":
      return { ...p, a: applyAffine(m, p.a), b: applyAffine(m, p.b) };
    case "arc":
      return transformArc(p, m);
    case "text":
      return {
        ...p,
        position: applyAffine(m, p.position),
        height: p.height * lengthFactor(m),
        rotation: p.rotation + Math.atan2(m.b, m.a),
      };
    case "fill":
      return transformFill(p, m);
  }
};

/** The primitives of `ids`, transformed and re-tagged with `source` (usually the preview). */
export const transformedPrimitives = (
  primitives: readonly DrawingPrimitive[],
  ids: ReadonlySet<ElementId>,
  m: Affine2,
  source: ElementId,
): DrawingPrimitive[] =>
  primitives.filter((p) => ids.has(p.source)).map((p) => ({ ...transformPrimitive(p, m), source }));
