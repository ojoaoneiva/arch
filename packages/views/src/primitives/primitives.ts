/**
 * Drawing primitives (doc 05): the renderer-independent result of deriving a view. Screen,
 * PDF and DXF all consume this list, so changing the 2D renderer never touches the views.
 */
import type { ElementId, Vec2 } from "@grafita/core";

export type LineStyle = "detail";

export interface LinePrimitive {
  readonly kind: "line";
  /** The model element this primitive was derived from (for picking and highlighting). */
  readonly source: ElementId;
  readonly a: Vec2;
  readonly b: Vec2;
  readonly style: LineStyle;
}

/** Grows with polyline, arc, text, hatch and image (M1). */
export type DrawingPrimitive = LinePrimitive;
